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
- All 26 Tailwind palettes, ready mixed or mixed by hand, and a choice of light, dark or the visitor's device.
- Menu builder for the main menu, its button and the footer, with preview and history.
- Page templates (six ready-made, or saved from any page), shared sections, logo and browser icon, and an announcement bar with start and end times.
- Vercel: the build lists missing settings. See DEPLOYMENT.md.
- Forms: four starting points, an editor with preview and history, a Form block, spam checks, an inbox, and CSV download for Admins.
- Collections: news, events, stories, volunteer roles and jobs, team and board, projects and campaigns, photo albums, videos, partners, testimonials, impact numbers, questions, documents. Topics. Drafts, scheduling, history, trash, search, bulk actions, own addresses with redirects, and a block that lists them on any page.
- Donations: bank and PayPal details that only a Super Admin can change, with their password. Nothing shows until someone confirms checking it. A "Ways to give" block, a log of every change, and a warning on Super Admins' dashboards for a week.
- Admin redesign: grouped side menu with icons, top bar, light, dark or device colours, a dashboard with real counts and messages per week, and cards, badges and tabs on every screen.
- Every old `.html` address leads to its new page. `sitemap.xml`, `robots.txt` and canonical addresses for search engines.
- Privacy and child safeguarding pages, written as drafts for CEVA and a lawyer to check. Footer links to them appear once they are live.
- A richer default look: contact strip, full-width opening, icon cards, coloured headings, date tiles for events and a dark footer.
- Fuller wording on 12 pages, a news draft and 14 field photos, with the wording published on 31 December 2026. The news item and 13 photos still wait for CEVA.
- Picture view for every page, uploads inside the picture chooser, and a dashboard with quick actions, upcoming events and newest pictures.
- Events and News pages are live, and the home page lists coming events and latest news once there are any.
- A page for each published person under Team and board, with their photo, role and a sharing card.
- Sharing previews: a picture, title and description for every live page and entry, and structured facts for Google.
- Carousels, cards and galleries hold pictures or videos, uploaded or by address, with the words beside, on top or under.
- Theme colours for each part of the website, from the navbar to the footer.
- A Visitors page in the admin with people and robots apart, and a cookie notice.
- Phase 6: security headers, picture caching, browser tests on three screen sizes with accessibility checks (`npm run test:e2e`), and pictures that fit their space with controls for staff.

- Words on pictures can be dragged to any place, with an own place for phones, and pictures have no shade unless staff choose one.
- Phase 7: README, and guides for staff, running the website, settings and adding a block.
- The website answers at `www.cevacdo.org` (seen 1 January 2027).

- Old addresses: Admins can send any old address to a live page or another website, and see which redirects no longer work.
- A photo editor wherever there is a photo: light, crop, background removal, size, repair, words, and always a way back.
- A Donate page, a Google map whose place staff choose themselves, and reminders that staff can clear.
- Photos, videos and words can be dragged to any place on any section. The same works in Pictures on pages and in news, events, stories, projects, roles and albums, which can also show galleries of photos and videos. More settings for each section, and new blocks: free space, one photo or video, tabs, table and buttons.

**Urgent:** email to `@cevacdo.org` and the missing backups. See [DEPLOYMENT.md](DEPLOYMENT.md).

**Not yet tested:** a donation change with a real password; the media, page, theme, menu, shared section, logo, announcement, forms, inbox and entry screens while signed in; staff invitations by email.

**Next:** email alerts and newsletter once there is an email account. Match the xhenvolt look once screenshots arrive.

**Blocked**
- AI writing help: needs AI credits on the Neon account.
- Email alerts, the newsletter, and emailing Super Admins when donation details change: need an email sending account (SMTP).

**To settle later**
- Deleting trash for good after 30 days needs a scheduled job.
- Resized pictures are made on request; add a CDN or stored copies if traffic grows.
