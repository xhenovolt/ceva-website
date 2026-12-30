# Progress

**Done**
- Phase 0: audit, strategy, content gaps.
- Neon: database, auth, private storage and AI gateway wired in. First migration applied. Public sign-up closed.
- Phase 2, first part: staff login, password by emailed code, roles checked on the server, staff list, site settings, activity log, dashboard.

**Not yet tested:** the admin area while signed in, because no staff account exists yet. Create the first one with `npm run admin:create -- person@example.org "Their Name"`.

**Next:** media library, then shadcn/ui and the page builder (Phase 3).

**Blocked**
- AI writing help: needs AI credits on the Neon account.
- Pushing: no GitHub remote is configured in this folder.

**To settle later**
- The public navigation bar is drawn by the root layout, so the admin area covers it. Moving it into a public-only layout is cleaner.
