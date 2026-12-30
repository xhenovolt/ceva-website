# Progress

**Done**
- Phase 0: audit, strategy, content gaps.
- Neon: database, auth, private storage and AI gateway wired in. First migration applied. Public sign-up closed.
- Phase 2, first part: staff login, password by emailed code, roles checked on the server, staff list, site settings, activity log, dashboard.

- Google sign-in, tested by the owner.
- Media library: upload, folders, search, trash, alt text, consent, focal point, "where is this used".

- Page builder: 16 blocks, visual editor, autosave, preview, publishing, scheduling, history, redirects, trash.
- CEVA's first 15 pages: 13 live, and Gallery and Donate as drafts. 18 photos imported as private.
- Theme studio: looks, colours, fonts, shape, header and footer styles, live preview, contrast warnings, saved looks, history.
- Menu builder for the main menu, its button and the footer, with preview and history.
- Page templates (six ready-made, or saved from any page), shared sections, logo and browser icon, and an announcement bar with start and end times.
- Vercel: the build lists missing settings. See DEPLOYMENT.md.

**Not yet tested:** the media, page, theme, menu, shared section, logo and announcement screens while signed in; staff invitations by email.

**Next:** Phase 4 (collections, forms, inbox, newsletter, donation settings). Match the xhenvolt look once screenshots arrive.

**Blocked**
- AI writing help: needs AI credits on the Neon account.
- Pushing: no GitHub remote is configured in this folder.

**To settle later**
- Deleting trash for good after 30 days needs a scheduled job.
- Some hosts limit upload size (Vercel: about 4.5 MB). Large photos are shrunk on the device first, but PDFs are not.
- Resized pictures are made on request; add a CDN or stored copies if traffic grows.
