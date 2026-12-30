// Adds CEVA's starting pages and photos: npm run db:seed -- path/to/photos
// Safe to run again: it only adds what is missing and never changes staff edits.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { config } from "dotenv";
import { Files } from "files-sdk";
import { neon } from "files-sdk/neon";
import pg from "pg";
import sharp from "sharp";
import { buildPage, PAGES, PHOTOS } from "./content.mjs";

config({ path: [".env.local", ".env"], quiet: true });
const folder = process.argv[2];
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
const storage = new Files({ adapter: neon({ bucket: "uploads" }) });

async function addPhoto([key, filename, alt]) {
  const { data, info } = await sharp(await readFile(join(folder, filename))).rotate()
    .resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true }).webp({ quality: 84 }).toBuffer({ resolveWithObject: true });
  const id = randomUUID();
  const storageKey = `media/${id}/original.webp`;
  await storage.upload(storageKey, data, { contentType: "image/webp" });
  await db.query(
    `insert into "Media" (id, filename, "storageKey", "mimeType", size, width, height, alt, "hasPeople", consent, "seedKey", "updatedAt")
     values ($1, $2, $3, 'image/webp', $4, $5, $6, $7, true, 'UNCONFIRMED', $8, now())`,
    [id, filename.replace(/^(events|team)_/, ""), storageKey, data.length, info.width, info.height, alt, `photo:${key}`],
  );
}

try {
  if (folder) {
    const have = new Set((await db.query(`select "seedKey" k from "Media" where "seedKey" like 'photo:%'`)).rows.map((r) => r.k));
    for (const photo of PHOTOS) if (!have.has(`photo:${photo[0]}`)) await addPhoto(photo);
  }
  const media = await db.query(`select "seedKey", id, alt, filename, width, height from "Media" where "seedKey" like 'photo:%' and "deletedAt" is null`);
  const photos = new Map(media.rows.map(({ seedKey, ...m }) => [seedKey.slice(6), m]));
  let added = 0;
  for (const page of PAGES) {
    const seo = { title: page.seo.title ?? "", description: page.seo.description ?? "" };
    const live = page.publish ? { title: page.title, seo, data: buildPage(page) } : null;
    const result = await db.query(
      `insert into "Page" (id, title, path, status, draft, published, seo, note, "seedKey", "publishedAt", "updatedAt")
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, date_trunc('milliseconds', now())) on conflict do nothing`,
      [randomUUID(), page.title, page.path, live ? "PUBLISHED" : "DRAFT", buildPage(page, photos), live, seo, page.note ?? null, `page:${page.key}`, live ? new Date() : null],
    );
    added += result.rowCount;
  }
  console.log(`Photos in the library: ${photos.size}. Pages added: ${added} of ${PAGES.length}.`);
} finally {
  await db.end();
}
