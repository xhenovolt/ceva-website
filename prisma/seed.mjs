// Adds CEVA's starting pages and photos: npm run db:seed -- path/to/photos
// Safe to run again: it only adds what is missing and never changes staff edits.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { randomBytes, randomUUID } from "node:crypto";
import { config } from "dotenv";
import { Files } from "files-sdk";
import { neon } from "files-sdk/neon";
import pg from "pg";
import sharp from "sharp";
import { buildPage, CONTACT_FORM, NEWS, PAGES, PHOTOS } from "./content.mjs";

config({ path: [".env.local", ".env"], quiet: true });
const folder = process.argv[2]?.startsWith("--") ? undefined : process.argv[2];
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
const storage = new Files({ adapter: neon({ bucket: "uploads" }) });

async function addPhoto([key, filename, alt, consent = "UNCONFIRMED"]) {
  const { data, info } = await sharp(await readFile(join(folder, filename))).rotate()
    .resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true }).webp({ quality: 84 }).toBuffer({ resolveWithObject: true });
  const id = randomUUID();
  const storageKey = `media/${id}/original.webp`;
  await storage.upload(storageKey, data, { contentType: "image/webp" });
  await db.query(
    `insert into "Media" (id, filename, "storageKey", "mimeType", size, width, height, alt, "hasPeople", consent, "seedKey", "updatedAt")
     values ($1, $2, $3, 'image/webp', $4, $5, $6, $7, $9, $10, $8, now())`,
    [id, filename.replace(/^(events|team)_/, ""), storageKey, data.length, info.width, info.height, alt, `photo:${key}`, consent !== "NOT_NEEDED", consent],
  );
}

try {
  if (folder) {
    const have = new Set((await db.query(`select "seedKey" k from "Media" where "seedKey" like 'photo:%'`)).rows.map((r) => r.k));
    for (const photo of PHOTOS) if (!have.has(`photo:${photo[0]}`)) await addPhoto(photo);
  }
  const media = await db.query(`select "seedKey", id, alt, filename, width, height, consent from "Media" where "seedKey" like 'photo:%' and "deletedAt" is null`);
  const photos = new Map(media.rows.map(({ seedKey, consent, ...m }) => [seedKey.slice(6), m]));
  // Visitors only get pictures that are described and cleared.
  const open = new Map(media.rows.filter((m) => m.alt && ["CONFIRMED", "NOT_NEEDED"].includes(m.consent)).map(({ seedKey, consent, ...m }) => [seedKey.slice(6), m]));
  const { id, name, fields, settings } = CONTACT_FORM;
  // Its address is random, like those of other forms, and it stays as staff leave it.
  await db.query(`insert into "Form" (id, name, slug, fields, settings, active, "updatedAt") values ($1, $2, $3, $4, $5, true, date_trunc('milliseconds', now())) on conflict do nothing`, [id, name, randomBytes(9).toString("base64url"), JSON.stringify(fields), JSON.stringify(settings)]);
  let added = 0;
  for (const page of PAGES) {
    const seo = { title: page.seo.title ?? "", description: page.seo.description ?? "" };
    const live = page.publish ? { title: page.title, seo, data: buildPage(page, open) } : null;
    const result = await db.query(
      `insert into "Page" (id, title, path, status, draft, published, seo, note, "seedKey", "publishedAt", "updatedAt")
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, date_trunc('milliseconds', now())) on conflict do nothing`,
      [randomUUID(), page.title, page.path, live ? "PUBLISHED" : "DRAFT", buildPage(page, photos), live, seo, page.note ?? null, `page:${page.key}`, live ? new Date() : null],
    );
    added += result.rowCount;
  }
  for (const n of NEWS) {
    const data = { date: n.date, summary: n.summary, picture: photos.get(n.photo) ?? null, body: n.body, topics: n.topics };
    await db.query(
      `insert into "Entry" (id, type, title, slug, data, note, "seedKey", "updatedAt") values ($1, 'news', $2, $3, $4, $5, $6, date_trunc('milliseconds', now())) on conflict do nothing`,
      [randomUUID(), n.title, n.slug, data, n.note, `news:${n.key}`],
    );
  }
  // With --refresh, pages that no one has edited in the admin area get the newest wording. The old wording is kept as a version.
  // Visitors see it only when --publish is given as well.
  let refreshed = 0;
  if (process.argv.includes("--refresh")) {
    const publish = process.argv.includes("--publish");
    for (const page of PAGES) {
      const { rows: [now] } = await db.query(
        `select id, title, seo, draft, published from "Page" p where "seedKey" = $1 and "deletedAt" is null
         and not exists (select 1 from "Version" v where v."entityId" = p.id and v."authorId" is not null)`, [`page:${page.key}`]);
      if (!now) continue;
      const draft = buildPage(page, photos);
      const live = now.published && publish ? { title: now.title, seo: now.seo, data: buildPage(page, open) } : now.published;
      const { rows: [{ same }] } = await db.query(`select draft = $2::jsonb and published is not distinct from $3::jsonb as same from "Page" where id = $1`, [now.id, draft, live]);
      if (same) continue;
      await db.query("begin");
      await db.query(`insert into "Version" (id, "entityType", "entityId", label, data) values ($1, 'page', $2, 'Before the new wording', $3)`,
        [randomUUID(), now.id, now.published ?? { title: now.title, seo: now.seo, data: now.draft }]);
      await db.query(`update "Page" set draft = $2, published = $3, note = case when note is null then null else $4 end, "publishedAt" = case when $5 then now() else "publishedAt" end, "updatedAt" = date_trunc('milliseconds', now()) where id = $1`, [now.id, draft, live, page.note ?? null, live !== now.published]);
      await db.query("commit");
      refreshed += 1;
    }
  }
  console.log(`Pages refreshed: ${refreshed}. Photos in the library: ${photos.size}. Pages added: ${added} of ${PAGES.length}.`);
} finally {
  await db.end();
}
