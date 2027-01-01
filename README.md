# CEVA website

The website of CEVA Community Development Organization, at [www.cevacdo.org](https://www.cevacdo.org), with its own admin area at `/admin`. Staff change the words, pictures, layouts, menus and colours there, without code.

## Where to look

| You want to | Read |
|---|---|
| Use the admin area | [docs/ADMIN_GUIDE.md](docs/ADMIN_GUIDE.md) |
| Put it online, back it up, undo a bad change, or look after the domain and email | [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) |
| Know what each setting is for | [docs/ENVIRONMENT.md](docs/ENVIRONMENT.md) |
| Add a new kind of page block | [docs/ADDING_A_BLOCK.md](docs/ADDING_A_BLOCK.md) |
| See what CEVA still has to answer or supply | [docs/CONTENT_NEEDED.md](docs/CONTENT_NEEDED.md) |
| Know why something was built this way | [docs/DECISIONS.md](docs/DECISIONS.md) |
| See what is done and what is next | [docs/PROGRESS.md](docs/PROGRESS.md) |

## What it runs on

- **Website:** Next.js 16 and React 19, in JavaScript. Hosted on Vercel, which puts every push to `main` online.
- **Database, staff login and files:** Neon (PostgreSQL 18, Neon Auth, and a private storage bucket).
- **Page editor:** Puck for pages, TipTap for longer text.

## Set it up on a computer

You need Node.js (version 26 was used), Git, and access to CEVA's Neon project.

1. Get the code and its packages:

   ```bash
   git clone https://github.com/xhenovolt/ceva-website
   cd ceva-website
   npm install
   ```

2. Create `.env.local` with the settings in [docs/ENVIRONMENT.md](docs/ENVIRONMENT.md). Never commit it or send it by chat or email.
3. Start the website, then open <http://localhost:3000>:

   ```bash
   npm run dev
   ```

> **Take care:** with the live settings, your computer uses the **live database and files**. What you publish or delete there is real. For experiments, make a copy first. See "Work on a copy" in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Runs the website while you work on it |
| `npm run lint` | Looks for mistakes in the code |
| `npm test` | Quick tests. They do not use the database |
| `npm run build` | Checks the settings and builds the website |
| `npm run test:e2e` | Opens the built website in Microsoft Edge at three screen sizes and checks it. Build first, and keep port 3100 free |
| `npm run test:services` | Checks the real database, login and storage. It uses whatever `.env.local` points to |
| `npm run db:deploy` | Applies waiting database changes |
| `npm run admin:create -- person@example.org "Their Name"` | Creates the first Super Admin, if there is none. Needs the Neon command line tool, signed in |

Before each push, `npm run lint`, `npm test` and `npm run build` must pass.

## Where things are

| Folder | What is in it |
|---|---|
| `src/app/(site)` | The public pages |
| `src/app/admin` | The admin area |
| `src/components/blocks` | The blocks pages are built from |
| `src/lib` | Rules and database work: pages, entries, media, forms, donations, theme, sign-in |
| `prisma` | The database structure, its changes, and CEVA's starting content |
| `tests` | `unit` (quick), `e2e` (in a browser) and `services` (real Neon services) |

Every admin page and action checks who is signed in and what their role allows. Keep to that in anything you add.
