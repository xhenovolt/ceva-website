import Link from "next/link";
import { money, reached } from "@/lib/campaign";
import { MAKE } from "@/lib/admin/screens";
import { showWhen } from "@/lib/collections";
import { mediaUrl } from "@/lib/media/rules";
import { can } from "@/lib/permissions";
import { ActivityList } from "./activity-list";
import { MessagesChart } from "./dashboard";
import { Icon } from "./icons";
import { StateBadge } from "./ui";
import { WebsiteNow } from "./website-now";

const ZONE = "Africa/Kampala";
const hour = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: ZONE });
const today = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: ZONE });
const day = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const people = (n) => (n === 1 ? "1 visitor" : `${n.toLocaleString("en")} visitors`);

export function greeting(now) {
  const h = Number(hour.format(now));
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

const Head = ({ title, href, more }) => <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-bold">{title}</h2>{href && <Link href={href} className="adm-btn adm-btn-soft">{more}</Link>}</div>;

function Waits({ todo }) {
  return (
    <section className="adm-card">
      <h2 className="mb-2 text-xl font-bold">{todo.length ? "Waiting for you" : "Nothing is waiting for you"}</h2>
      {!todo.length && <p className="text-dim">Every message is read, and every change is published.</p>}
      <ul className="adm-todo">
        {todo.map((t) => (
          <li key={t.label}>
            <Link href={t.href}>
              <span className="adm-tile" data-tone={t.tone}><Icon name={t.icon} /></span>
              <span className="min-w-0"><span className="block font-bold">{t.label}</span><span className="block text-sm text-dim wrap-anywhere">{t.note}</span></span>
              <span aria-hidden="true" className="ml-auto text-xl text-dim">›</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function CampaignCard({ campaign, mayChange }) {
  const part = reached(campaign);
  return (
    <section className="adm-card flex flex-col">
      <h2 className="text-xl font-bold">Campaign running now</h2>
      <p className="mt-1 text-dim wrap-anywhere">{campaign.text}</p>
      {part !== null && (
        <div className="mt-5">
          <p className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4"><span className="text-3xl font-extrabold">{money(campaign.raised, campaign.currency)}</span><span className="text-dim">{part}% of {money(campaign.target, campaign.currency)}</span></p>
          <div aria-hidden="true" className="adm-raised"><span style={{ width: `${part}%` }} /></div>
        </div>
      )}
      {mayChange && <p className="mt-auto pt-5"><Link href="/admin/announcement" className="adm-btn adm-btn-soft">{part === null ? "Change the campaign" : "Update the amount"}</Link></p>}
    </section>
  );
}

/** The last fourteen days. The table on the Visitors screen has the same numbers. */
function Visits({ visits, titles }) {
  const most = Math.max(...visits.days.map((d) => d.visitors));
  const change = visits.before ? visits.visitors - visits.before : null;
  const name = (d) => day.format(new Date(`${d.at}T00:00:00Z`));
  return (
    <section className="adm-card">
      <Head title="Visitors" href="/admin/visitors" more="All numbers" />
      <p className="text-4xl font-extrabold tabular-nums">{visits.visitors.toLocaleString("en")}</p>
      <p className="text-dim">in the last 7 days, {visits.today} today{change ? `. That is ${Math.abs(change)} ${change > 0 ? "more" : "fewer"} than the 7 days before` : ""}.</p>
      {most > 0 && (
        <div className="mt-10">
          <div aria-hidden="true" className="adm-bars">{visits.days.map((d) => <div key={d.at} className="adm-bar">{d.visitors > 0 && <span style={{ height: `${(d.visitors / most) * 100}%` }} />}<b>{name(d)}: {people(d.visitors)}</b></div>)}</div>
          <p aria-hidden="true" className="mt-2 flex justify-between text-sm text-dim"><span>{name(visits.days[0])}</span><span>Today</span></p>
        </div>
      )}
      {visits.pages.length > 0 && (
        <>
          <h3 className="mt-5 font-bold">Opened most this week</h3>
          <ol className="mt-1">{visits.pages.map((p) => <li key={p.name} className="flex justify-between gap-4 border-t border-line py-2 first:border-0"><span className="min-w-0 wrap-anywhere">{titles.get(p.name) ?? p.name}</span><span className="shrink-0 tabular-nums text-dim">{people(p.visitors)}</span></li>)}</ol>
        </>
      )}
    </section>
  );
}

/** The first screen after signing in. `home` comes from getHome. */
export function Home({ staff, home, denied, now = new Date() }) {
  const { waiting, todo, logs, giving, pages, entries, pictures, weeks, visits, events, campaign } = home;
  const mayEdit = can(staff.role, "content.draft");
  const live = pages.filter((p) => p.live);
  const make = MAKE.filter((m) => can(staff.role, m.needs));
  const recent = [...pages].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 5);
  const titles = new Map(pages.map((p) => [p.path, p.title]));
  return (
    <div className="space-y-8">
      <div className="adm-stage">
        <div className="min-w-0">
          <p className="font-semibold text-[#ffd34d]">{today.format(now)}</p>
          <h1 className="mt-2 text-4xl leading-[1.05] wrap-anywhere md:text-5xl">{greeting(now)}, {staff.name.split(" ")[0]}</h1>
          <p className="mt-4 max-w-md text-lg">The website is live with {live.length} pages{entries > 0 && ` and ${entries} ${entries === 1 ? "other item" : "other items"}`}. {people(visits.today)} came today{waiting > 0 && `, and ${waiting === 1 ? "1 message is" : `${waiting} messages are`} waiting`}.</p>
          <div className="mt-6 flex flex-wrap gap-2">
            {waiting > 0 ? <Link href="/admin/inbox" className="adm-pill adm-pill-sun"><Icon name="inbox" />Read messages</Link> : mayEdit && <Link href="/admin/pages" className="adm-pill adm-pill-sun"><Icon name="edit" />Change a page</Link>}
            <a href="/" target="_blank" rel="noreferrer" className="adm-pill"><Icon name="open" />Open the website</a>
          </div>
        </div>
        {live.length > 0 && <WebsiteNow pages={live.map(({ id, title, path }) => ({ id, title, path }))} mayEdit={mayEdit} />}
      </div>
      {denied && <p role="alert" className="rounded-xl border-l-4 border-bad bg-bad-soft px-4 py-3 text-bad">Your role does not allow that page.</p>}
      {giving.length > 0 && (
        <section className="rounded-2xl border-l-4 border-bad bg-bad-soft p-5">
          <h2 className="mb-1 text-lg font-bold">Donation details changed this week</h2>
          <p className="mb-4">If you do not recognise a change, <Link href="/admin/donations" className="font-semibold text-brand underline">take those details off the website</Link> and speak to the person named.</p>
          <ActivityList logs={giving.slice(0, 2)} />
          {giving.length > 2 && <p className="mt-3 text-sm">{giving.length - 2} more in the <Link href="/admin/activity" className="font-semibold text-brand underline">activity log</Link>.</p>}
        </section>
      )}
      <div className={campaign ? "grid gap-6 lg:grid-cols-2" : ""}>
        <Waits todo={todo} />
        {campaign && <CampaignCard campaign={campaign} mayChange={can(staff.role, "content.publish")} />}
      </div>
      {make.length > 0 && (
        <section>
          <h2 className="mb-3 text-xl font-bold">Make something new</h2>
          <ul className="adm-make">{make.map((m) => <li key={m.label}><Link href={m.href}><Icon name={m.icon} />{m.label}</Link></li>)}</ul>
        </section>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="min-w-0 space-y-6">
          <Visits visits={visits} titles={titles} />
          {weeks && <MessagesChart weeks={weeks} />}
        </div>
        <div className="min-w-0 space-y-6">
          <section className="adm-card">
            <Head title="Changed last" href="/admin/pages" more="All pages" />
            <ul className="divide-y divide-line">
              {recent.map((page) => (
                <li key={page.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2">
                  <Link href={`/admin/pages/${page.id}${mayEdit ? "/edit" : ""}`} className="mr-auto inline-flex min-h-11 items-center gap-3 font-semibold hover:text-brand hover:underline">
                    {/* eslint-disable-next-line @next/next/no-img-element -- private file, served by our own route */}
                    <span className="adm-tile">{page.cover ? <img src={page.cover} alt="" loading="lazy" /> : <Icon name="pages" />}</span>{page.title}
                  </Link>
                  <StateBadge live={page.live} changed={page.changed} scheduled={page.scheduled && "Scheduled"} />
                </li>
              ))}
            </ul>
          </section>
          <section className="adm-card">
            <Head title="Coming events" href="/admin/entries?type=event" more="All events" />
            {!events.length && <p className="text-dim">Nothing planned yet.{mayEdit && " Add an event, and it will show here until it is over."}</p>}
            <ul className="divide-y divide-line">
              {events.map((event) => (
                <li key={event.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2">
                  <span className="mr-auto min-w-0"><Link href={`/admin/entries/${event.id}${mayEdit ? "/edit" : ""}`} className="block py-1 font-semibold wrap-anywhere hover:text-brand hover:underline">{event.title}</Link><span className="block text-sm text-dim">{[showWhen(event.starts) || "No date yet", event.place].filter(Boolean).join(" · ")}</span></span>
                  <StateBadge live={event.live} changed={event.changed} scheduled={event.scheduled && "Scheduled"} />
                </li>
              ))}
            </ul>
          </section>
          {logs.length > 0 && <section className="adm-card"><Head title="What staff did" href="/admin/activity" more="Activity log" /><ActivityList logs={logs} /></section>}
        </div>
      </div>
      {pictures.length > 0 && (
        <section>
          <Head title="Newest photos" href="/admin/media" more="Photo library" />
          <ul className="grid grid-cols-4 gap-2 md:grid-cols-8 md:gap-3">
            {pictures.map((picture) => (
              <li key={picture.id}>
                <Link href={`/admin/media/${picture.id}`} className="block overflow-hidden rounded-2xl">
                  {/* eslint-disable-next-line @next/next/no-img-element -- private file, served by our own route */}
                  <img src={mediaUrl(picture.id, { w: 320, ratio: "1x1", v: picture.updatedAt.getTime() })} alt={picture.alt || picture.filename} loading="lazy" className="aspect-square w-full bg-soft object-cover transition-transform hover:scale-105 motion-reduce:transition-none" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
