# Running the website

For whoever looks after the website, the domain and the accounts. Staff who only change content need [ADMIN_GUIDE.md](ADMIN_GUIDE.md) instead.

- [Fix the email first](#fix-the-email-first)
- [Who holds what](#who-holds-what)
- [Settings Vercel needs](#settings-vercel-needs)
- [Put a change online](#put-a-change-online)
- [Undo a bad change](#undo-a-bad-change)
- [Backups](#backups)
- [Work on a copy](#work-on-a-copy)
- [Launch checklist](#launch-checklist)
- [Regular checks](#regular-checks)

## Fix the email first

**As seen on 1 January 2027, email sent to `@cevacdo.org` addresses is very likely not arriving.**

The domain now leads to Vercel, which hosts the website but does not receive email. The email record (MX) says "deliver to `cevacdo.org`", so it moved to Vercel too. `mail.cevacdo.org` did the same. The mailboxes are still on the old server, `172.93.111.136`, which still answers.

Sign in to the hosting control panel (Crystal Web Host runs the domain's records), open the **Zone Editor** for `cevacdo.org`, and change two records in this order:

| | Name | Now | Change to |
|---|---|---|---|
| 1 | `mail.cevacdo.org` | CNAME to `cevacdo.org` | **A** record to `172.93.111.136`. Delete the CNAME first, because a name cannot have both |
| 2 | `cevacdo.org` | MX, priority 0, to `cevacdo.org` | MX, priority 0, to **`mail.cevacdo.org`** |

Change nothing else. If the panel has **Email Routing**, it should say **Local Mail Exchanger**. If you are unsure, send the host this section and ask them to do it.

Then:

1. Wait up to four hours, which is how long other servers remember the old records.
2. Check the records with the commands under [Check the records](#check-the-records).
3. Send a message from a Gmail address to `info@cevacdo.org`, and reply to it. Both must arrive.
4. If a mail app warns about the certificate of `mail.cevacdo.org`, ask the host to renew it (AutoSSL).

Until this is fixed, staff can read older messages at <https://webmail.cevacdo.org>. Senders' servers usually keep trying for a few days, so some waiting messages may still arrive. Others will have been returned to the sender.

### The records as they should be

Seen on 1 January 2027, except the two marked **change**.

| Name | Type | Value | For |
|---|---|---|---|
| `cevacdo.org` | NS | `ns1.crystalwebhost.com`, `ns2.crystalwebhost.com` | Who runs the records. Do not move them to Vercel: the email records would be lost unless copied first |
| `cevacdo.org` | A | `216.198.79.1` | Website (Vercel) |
| `www.cevacdo.org` | CNAME | `9fa768545c5ca04b.vercel-dns-017.com` | Website (Vercel) |
| `cevacdo.org` | MX | 0 `mail.cevacdo.org` (**change**) | Receiving email |
| `mail.cevacdo.org` | A | `172.93.111.136` (**change**) | Mail server |
| `cevacdo.org` | TXT | `v=spf1 +a +mx +ip4:103.195.100.11 +ip4:172.93.111.136 ~all` | SPF: who may send as CEVA |
| `default._domainkey.cevacdo.org` | TXT | `v=DKIM1; k=rsa; p=…` (long; never retype it) | DKIM: signs CEVA's email |
| `_dmarc.cevacdo.org` | TXT | `v=DMARC1; p=none;` | DMARC |
| `webmail`, `cpanel`, `autodiscover`, `autoconfig`, `ftp` | A | `172.93.111.136` | Webmail, control panel, mail app setup |

Keep paying for the old hosting: the mailboxes and these records live there, even though the website does not.

### Check the records

```powershell
nslookup -type=MX cevacdo.org 1.1.1.1
```

```powershell
nslookup mail.cevacdo.org 1.1.1.1
```

The first must name `mail.cevacdo.org`. The second must give `172.93.111.136`.

## Who holds what

Fill this in and keep it somewhere safe, not here. Never write passwords in this project. Each account should belong to CEVA, with two people able to sign in.

| Account | What it is for | If it is lost |
|---|---|---|
| Crystal Web Host | Domain records and mailboxes | No email, and no way to move the website |
| The company the domain was bought from | Owning the name | The name can expire |
| Vercel | Hosting the website | No new versions |
| Neon | Database, staff login, pictures and files | Everything staff made |
| GitHub | The code | No new versions |

## Settings Vercel needs

Secret settings are never stored on GitHub, so Vercel must be given them once. Copy these seven from `.env.local`, for **Production** only, and mark them as sensitive:

| Name | Without it |
|---|---|
| `DATABASE_URL` | Nothing loads |
| `NEON_AUTH_BASE_URL` | Staff cannot sign in |
| `NEON_AUTH_COOKIE_SECRET` | Staff cannot sign in |
| `AWS_ACCESS_KEY_ID` | No pictures |
| `AWS_SECRET_ACCESS_KEY` | No pictures |
| `AWS_ENDPOINT_URL_S3` | No pictures |
| `AWS_REGION` | No pictures. Set it even though Vercel has a value of its own, which is for its servers |

They are under **Settings**, then **Environment Variables**. Redeploy afterwards: Vercel reads them only when it builds. If one is missing, the build log lists every missing name. Leave the others out. `DATABASE_URL_UNPOOLED` is only for database changes and backups made from a computer.

## Put a change online

This is for changes to the code. Changes made in the admin area go live when staff press **Publish**.

1. Run `npm run lint`, `npm test` and `npm run build`. All must pass. For changes to pages or looks, also run `npm run test:e2e`.
2. If `prisma/migrations` has something new, take a snapshot (see [Backups](#backups)), then run `npm run db:deploy`. Only add to the database in this step. Remove old parts in a later release, so the version before still works if you go back.
3. Push to `main`. Vercel builds it and puts it online. If the build fails, the old version stays.
4. Check that <https://www.cevacdo.org/api/health> answers `{"ok":true}`, then open Home and sign in at `/admin`.

Never run `prisma migrate reset`, or `prisma db push --accept-data-loss`, on the live database: they delete what is in it. `npm run db:migrate` is for a copy only, because it can offer to reset the database.

## Undo a bad change

First find out what is wrong, because each kind is undone in its own place.

| What went wrong | What to do |
|---|---|
| The words, pictures or look of a page | In the admin, open **History** and restore an older copy. See [ADMIN_GUIDE.md](ADMIN_GUIDE.md). Nothing else is needed |
| The website broke after new code went online | Go back to the version before, below |
| Entries, messages or pages were lost from the database | Restore the database, below |

### Go back to the version before

1. In Vercel, open the project. On the **Production Deployment** tile, press **Instant Rollback**.
2. Choose the version, press **Continue**, check the addresses listed, and press **Confirm Rollback**. The free Hobby plan offers only the version just before this one.
3. Tell the developer. **After a rollback, new pushes no longer go live by themselves.** When the code is fixed, press **Manage** on the same tile and choose the new version.

A rollback changes the code only. The content in the database stays as it is.

### Restore the database

> A restore replaces **everything** with how it was at that moment: pages, messages, staff accounts and donation details. Later changes are lost from the live website. Tell all staff to stop working first.

1. In the Neon console, open the project `ceva-website`, the branch `production`, then **Backup & Restore**.
2. To go back to a moment, choose **Restore from history** and set the time. To use a snapshot, choose **Restore** beside it, then **Multi-step restore**, which makes a copy you can look at first.
3. Check the time, including its time zone, and confirm. The address of the database stays the same. Neon keeps the state before the restore as a branch with `_old_` in its name. Delete that branch only when all is well.
4. Redeploy in Vercel, so the website forgets its saved copies. Then check Home, `/admin` and the Inbox.

Pictures and files are kept apart, and a database restore does not bring them back. This restore has not been rehearsed on this project.

## Backups

**As seen on 1 January 2027, there are no backups beyond the last six hours.** The Neon project keeps six hours of history, which is what its Free plan allows, and no snapshot exists. A mistake noticed the next morning could not be undone.

| What | Kept where | How far back | Do |
|---|---|---|---|
| Code | GitHub, and each developer's computer | All of it | Nothing |
| Older copies of pages and entries | The database | See **History** in the admin | Nothing |
| Database | Neon | **6 hours** | Snapshot now, and a monthly copy outside Neon |
| Pictures, videos and files | Neon storage bucket `uploads` | **No older copies** | Keep the originals, and a monthly copy |

**Best choice:** move the Neon project to a paid plan. Launch allows up to 7 days of history and automatic daily, weekly or monthly snapshots. Set both after upgrading, because the history starts at 1 day.

### Take a snapshot

Do this now, and before every database change. The Free plan holds one, so delete the old one first.

In the Neon console, under **Backup & Restore**, press **Create snapshot**. Or, with the Neon tool signed in, from the project folder:

```powershell
neon snapshots create --branch production --name before-change
```

```powershell
neon snapshots list
```

### A monthly copy outside Neon

A snapshot is lost with the Neon account, so keep a copy elsewhere too. These two commands have **not been tried yet**: the tools they need are not on the computer this was written on.

For the database, install the PostgreSQL 18 tools. Put the value of `DATABASE_URL_UNPOOLED` in place of the words in capitals:

```powershell
pg_dump -Fc -v -d "DATABASE_URL_UNPOOLED" -f ceva-2027-01.dump
```

For pictures and files, install the AWS command line tool, and give it the four `AWS_` settings from `.env.local`:

```powershell
aws s3 sync s3://uploads ceva-files --endpoint-url $env:AWS_ENDPOINT_URL_S3
```

These copies hold visitors' messages, staff details, and photos of children. Keep them on an encrypted drive that few people can open. Keep three months and delete older ones. Twice a year, restore one into a new, empty Neon project to prove that it works:

```powershell
pg_restore -v -d "ADDRESS_OF_THE_EMPTY_DATABASE" ceva-2027-01.dump
```

## Work on a copy

Use a Neon branch to try things without touching the live website:

```powershell
neon checkout my-test
```

This makes a copy and points `.env.local` to it. New copies delete themselves after 7 days. Check that `NEON_AUTH_COOKIE_SECRET` is still in the file. To return to the live one:

```powershell
neon checkout production
```

A copy holds real people's details, so treat it with the same care.

## Launch checklist

The website already answers at `www.cevacdo.org`. Checked from outside on 1 January 2027:

- [x] `cevacdo.org` leads to `www.cevacdo.org`, with a secure connection
- [x] `/api/health` answers `{"ok":true}`
- [x] All nine addresses of the old website lead to a page of the new one
- [x] `sitemap.xml` and `robots.txt` use `www.cevacdo.org`
- [x] `/admin` asks for a sign-in, and `https://www.cevacdo.org` is a trusted domain in Neon Auth

Still to do, most urgent first:

- [ ] **Email:** change the two records under [Fix the email first](#fix-the-email-first), and test both ways
- [ ] **Backup:** take a first snapshot, and decide on the paid plan
- [ ] Sign in at `https://www.cevacdo.org/admin` by password and by Google
- [ ] Send a message through the contact form, and find it in the **Inbox**
- [ ] Settle the questions under "Must be answered before launch" in [CONTENT_NEEDED.md](CONTENT_NEEDED.md), above all the phone number, photo consent, and the privacy and child safeguarding pages
- [ ] Have a Super Admin check the bank and PayPal details against bank records before they are shown
- [ ] Ask the old host to clear what is left of the old website from its server, without touching the mailboxes
- [ ] Create CEVA's own Google sign-in and email sending account. See [ENVIRONMENT.md](ENVIRONMENT.md)
- [ ] Add the website in Google Search Console and submit `https://www.cevacdo.org/sitemap.xml`
- [ ] Check when the domain and the old hosting must be renewed, and who pays

**There is no way back to the old website.** Its pages are no longer on the old server. If the new website fails, use the rollback above and do not move the domain back.

### If the domain is ever moved again

1. Write down every record first, or export the zone.
2. Change only the `A` record of `cevacdo.org` and the `CNAME` of `www`. Leave MX, SPF, DKIM, DMARC and `mail` alone.
3. Make sure the MX record never names `cevacdo.org` itself, or email follows the website.
4. Add the new address to the trusted domains in Neon Auth, or staff cannot sign in there. Redeploy, so the sitemap uses it.
5. Test the website, then email both ways.

## Regular checks

| When | What |
|---|---|
| Every working day | Someone reads the **Inbox**: the website sends no email alerts yet |
| Every month | Copy the database and files. Disable staff who have left |
| Every three months | Update packages: `npm outdated`, then the tests, build and browser tests before pushing |
| Twice a year | Restore a copy into an empty project |
| Every year | Renew the domain and hosting |

A free uptime service can watch `/api/health` and tell someone when it stops answering `{"ok":true}`.

## Good to know

- The live website and a computer with the same `.env.local` share one database. A change published in one is in the other's database at once, though the other may show its saved copy for a while.
- Vercel refuses uploads above about 4.5 MB. Large photos are made smaller first, and other files above 4 MB go straight to the storage bucket, so staff do not notice the limit.
- The old addresses are listed in `src/lib/old-addresses.js`.
