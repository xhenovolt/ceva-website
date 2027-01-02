# Decisions

| # | Decision | Why |
|---|---|---|
| 1 | The app lives at the repository root | The folder already held a create-next-app scaffold there |
| 2 | Kept the scaffold's Next.js 16.5.3, Cache Components and Partial Prefetching settings | They suit "cache published content, refresh on publish" |
| 3 | Prisma pinned to 7 | Prisma 8 requires generated TypeScript |
| 4 | All collections share one `Entry` table, with a Zod schema per type | One set of tested code for drafts, versions, trash, search and bulk actions. Adding a collection needs no migration |
| 5 | Draft and published copies are separate columns | Editing can never change the live page |
| 6 | Theme fonts come from a fixed list of system fonts | No font downloads on slow connections, and no CSS injection |
| 7 | Env variable names follow Neon | They are what `neon env pull` writes |
| 8 | Ten photos showing children, or people who may be under 18, import as unpublished | Consent is unconfirmed |
| 9 | "Adoption of some children" from the profile is left out | It has a specific legal meaning CEVA should confirm first |
| 10 | Staff login uses Neon Auth, not self-hosted Better Auth | Requested by the project owner. Cost: no two-factor login yet |
| 11 | A `Staff` table decides roles and access | Having a login must never be enough to get in |
| 12 | `neon.ts` is the one TypeScript file | Neon's tooling requires that name |
| 13 | Media will be served through the app from a private bucket | Photos without confirmed consent must not have a public address |
| 14 | Only Super Admins manage staff | Creating logins needs Neon's admin role, which can also reset anyone's password |
| 15 | Staff set their own password with an emailed code | No password is ever created, shown or sent by another person |
| 16 | Staff can sign in with Google as well as a password | Google's 2-Step Verification partly covers the missing two-factor login. Only people on the staff list get in |
| 17 | `suppressHydrationWarning` on admin form controls | Password managers add attributes to them before React starts, which is harmless |
| 18 | New pictures are private until described and consent is settled | Photos of children must never appear by accident. The rule is checked each time the server sends a file |
| 19 | Uploads are re-encoded and the original is not kept | Removes GPS and other hidden data, and anything harmful inside the file |
| 20 | Browsers may keep a public picture for one hour | Withdrawing consent must take effect quickly |
| 21 | Cropping uses a focal point, not a permanent cut | One picture fits every layout, and the choice can be changed later |
| 22 | Visitors' pages are drawn by our own small renderer, not Puck | Keeps the editor's code out of public pages, and lets the server recheck consent for each picture |
| 23 | A page cannot be published with empty required settings, broken links or private pictures | Staff see what to fix, and placeholders never go live |
| 24 | Scheduled pages go live when their time passes, without a timer job | Works on any host. Only pages that are not live yet can be scheduled |
| 25 | Public pages are prepared whole (`ensureStatic`) | Missing pages answer 404 and moved pages redirect properly |
| 26 | Carousels scroll natively and have buttons; any that move alone have Pause | They work by touch and keyboard, and respect reduced-motion settings |
| 27 | Database reads are retried once after a dropped connection; writes never are | The database closes idle connections, and repeating a write could save it twice |
| 28 | CEVA's first pages are live with words only; their drafts hold the photos | Consent has not been confirmed for any photo |
| 29 | The header, footer and menu belong to the public pages only | The admin area no longer loads them. Links to pages that are not live are left out |
| 30 | Theme and menu changes stay in the browser until published, and each published version is kept (the last 50) | One rule to learn: nothing changes for visitors before Publish. Any version can be opened and published again |
| 31 | Menu links point to the page itself, not its address | Moving a page does not break the menu, and links to pages that are not live stay hidden |
| 32 | Fonts come from a list of ones already on people's devices | No font downloads on slow connections, and staff cannot inject code |
| 33 | Low contrast gives a warning but does not block publishing | The brief asks for a warning, and staff may have a good reason |
| 34 | A shared section cannot hold another one, or sit inside a column | They can never go round in circles, and pages stay easy to follow |
| 35 | A page shows the published copy of a shared section, and cannot go live before it | Drafts of shared words never reach visitors |
| 36 | Ready-made templates have empty settings with prompts, not sample text | No made-up words can be published by mistake |
| 37 | The logo and icon must pass the same description and consent rules as any picture | One rule for everything visitors see |
| 38 | The build stops and names every missing setting | One clear message instead of one failure per setting |
| 39 | Every form must say why CEVA asks for the details | The brief and Uganda's Data Protection and Privacy Act, 2019 |
| 40 | Likely spam is set apart in the inbox, never thrown away, and there is no picture puzzle | A real person is never lost or blocked, and nothing is sent to another company |
| 41 | Each answer is stored with the question as it was asked | Changing a form later does not change the meaning of old answers |
| 42 | One connection can send 20 messages in ten minutes. Only a scrambled form of its address is kept, and it is cleared later | Phone networks put many people behind one address |
| 43 | Editors read messages. Only Admins download them or delete them for good, and both are logged | They are people's private details |
| 44 | A story cannot go live until staff confirm that the person agreed, and that CEVA has it on file | The brief's rules on consent |
| 45 | Event dates are stored as Uganda's clock shows them | They never shift with the visitor's time zone |
| 46 | Past events and closed roles leave the lists by themselves, usually within an hour or so. Their own pages stay | No out-of-date lists, and shared links keep working |
| 47 | Entries have set boxes to fill in, not free layouts | Quick to write on a phone, and every entry looks right. Pages remain for free layouts |
| 48 | Programmes stay as pages, not entries | There are six, they rarely change, and each has its own layout |
| 49 | Topics are words typed on an entry, separated by commas, and saved with its draft | Nothing extra to manage, and a changed topic goes live only on publishing |
| 50 | Partners and testimonials also need confirmed agreement, and every impact number needs a source | No partner, quote or number appears unless CEVA can stand behind it |
| 51 | Videos load only when someone presses play | Saves visitors' data, and YouTube learns nothing before that |
| 52 | Every donation change needs a Super Admin's password, five tries in 15 minutes, checked by Neon Auth | An unlocked computer or stolen sign-in is not enough to redirect gifts |
| 53 | Editing donation details takes them off the website until they are checked again | A wrong or changed account number is never shown by accident |
| 54 | The activity log keeps only the last four characters of changed details | Enough to recognise a change without spreading account numbers |
| 55 | Until email works, changes to donation details show on every Super Admin's dashboard for a week | The brief asks for an email, which needs an email sending account |
| 56 | Password-testing calls and oddly written addresses are refused by the sign-in proxy | Tries are always counted, and closed sign-up cannot be reached with an encoded slash |
| 57 | Tailwind palettes come from the installed tailwindcss package (MIT), as fixed colour codes in `src/lib/palettes.js` | All 26 official palettes, with nothing loaded from another website |
| 58 | Every look has light and dark colours, and an Admin chooses light, dark or the visitor's device | Works with CSS alone, so pages never flash the wrong colours |
| 59 | At night the footer and deep gradient are toned down | Full-strength colours glare on a dark page |
| 60 | The admin area follows current dashboard layouts (Hope UI's public demo was the main reference) with its own code and icons | Those templates are licensed products, and a small set of own pieces is lighter |
| 61 | Each staff member picks light, dark or device colours and a wide or narrow menu, kept in cookies for `/admin` only | The first paint is already right, and the public website is not affected |
| 62 | Admin colours are named variables in `globals.css`, with a contrast test for light and dark | One place to change, and text stays readable |
| 63 | Dashboard numbers and the chart come only from the database; the page editor stays light | No made-up figures, and the Puck editor has no dark version |
| 64 | An old address leads to the first live page in its list, and only the intended page gets a permanent redirect | Donate and Gallery are still drafts. Browsers and Google remember a permanent redirect, so a stand-in must be temporary |
| 65 | The old profile PDF's address leads to About for now | The file names an unconfirmed phone number and address, a second email address, and partners who have not agreed to be named |
| 66 | Search engines get the production domain that Vercel reports | It follows when cevacdo.org moves, with no new setting to keep |
| 67 | Privacy and child safeguarding are drafts, with each gap marked in the text | They describe what the website really does; the promises are CEVA's to agree, after a legal review |
| 68 | A page, shared section or entry whose words include "Needs content from CEVA" cannot be published | Unfinished text never reaches visitors by accident |
| 69 | A shared link shows the page's first approved picture that is at least 600 px wide, or else a card with its title, the emblem and the theme colours | Nothing extra for staff to do, and a photo without consent can never be used |
| 70 | Cards at `/share/…` only show titles of live pages, as small JPGs | Nobody can use the website to make a picture with their own words, and WhatsApp skips large files |
| 71 | Google is told facts only from details staff filled in: CEVA itself, the way to each page, news, stories and events | No unconfirmed phone number or address is given out this way |
| 72 | Each published person under Team and board has a page at `/team/…`. Its card holds their whole portrait | A wide cut of a portrait would lose the head, and the old portraits are only 231 px wide |
| 73 | The default look borrows ideas, not files, from the eCharity template: layered sections, cards over the opening, two-colour headings, date tiles and a full footer | It is a paid template from 2016. Our own code is lighter, works in dark mode and follows CEVA's colours |
| 74 | Areas without an approved photo show rings and a sun drawn from the emblem | Pages look finished before photo consent is confirmed |
| 75 | Section headings are a theme setting (two colours, one colour, plain) and cards can have an icon | Staff can tone the look down or up without code |
| 76 | World Vision and Musana guide which topics a page covers (why it matters, how it works, questions). No wording, figures or stories are taken from them | Their results are not CEVA's, and Musana works in the same district. World Vision's site refuses automated reading, so the notes of 30 December 2026 are used |
| 77 | 14 of 236 photos from the field day of 8 February 2026 are in the media library. 13 show people and stay private until consent is confirmed. The photo of exercise books shows nobody and can be used | The photos show children |
| 78 | `npm run db:seed -- --refresh` loads new wording as drafts on pages no one has edited, and keeps the old wording as a version. Adding `--publish` makes it live | New wording can be checked first, and staff edits are never overwritten |
| 79 | “Pictures on pages” shows every picture of a page, section by section, next to the full page editor. It edits the same draft, so the same checks, versions and Publish button apply | Changing a photo should not need the page editor |
| 80 | Pictures can be uploaded, described and given a consent decision in the same window where they are chosen. An Author can describe them, and an Editor decides on consent. A refusal can be changed only in the photo library | Going to another screen for each photo was slow, and unfinished photos blocked publishing without saying where |
| 81 | A list of entries with nothing to show, and no words for that, leaves no empty space on the page. Menu links to Events and News appear once those pages are live | The home page can hold “Coming up” and “Latest news” before there are any |
| 82 | Every slide, card and gallery entry can hold a picture or a video, and staff choose where its words go: beside, on top, under or not shown | Carousels were limited to pictures with the words at the side |
| 83 | A picture with words on top always gets a dark shade, in three strengths | White words on a bright photo cannot be read |
| 84 | Uploaded videos go from the browser straight to the private bucket, up to 60 MB. The server then checks the type, removes position notes and keeps the video private until it has a description and a consent decision | Hosts limit what passes through the website to a few MB, and field videos show people |
| 85 | Videos that play by themselves have no sound, stop when out of view, and wait for a press when a visitor asked for less movement or less data | Mobile data is expensive, and sudden sound or movement is unwelcome |
| 86 | Each part of the website (navbar, menus, strip above, carousel, words on pictures, headings, cards, buttons, form boxes, footer) can keep its usual colours, use a theme colour, or have its own | Staff want to colour each part. Theme colours keep working in light and dark, and the editor warns when words are hard to read |
| 87 | A photo on another website can be used by its address. The library keeps the address, not the photo, with the same description and consent rules. Only photos from Facebook and Instagram are copied | Their addresses stop working after some days |
| 88 | Videos from YouTube, TikTok, Facebook and Vimeo show our own cover and play button, and load nothing from there until someone presses play. Titles, logos and suggestions are off as far as each player allows | A clean look, less data and more privacy. The makers do not allow covering their player, so a small mark can still appear while a video plays |
| 89 | On Home, only the large third photo has its words on top. The first two are small upright phone photos and stay beside their words | Stretched across a screen they would be blurry |
| 90 | Visitors are counted by the website itself, without a cookie: a scrambled code from the internet address and browser, with a key that changes every day and is then deleted | No outside company learns who reads the website, and the codes cannot lead back to anyone |
| 91 | People are counted by a script after a page has been in view for one second. Robots are recognised by name and counted apart in `proxy.js`, which only runs for them. Staff and local computers are not counted | Robots rarely run scripts, and nobody waits for the counting |
| 92 | The only optional cookie recognises a returning browser for 180 days. Accept and Decline look the same, a browser that asks for privacy counts as no, and “Cookie choices” in the footer changes the answer | A real choice, and the website works the same either way |
| 93 | Every picture, video and PDF spot shows Upload first, then the library, then a link. Files over 4 MB go straight from the browser to the bucket | Links are an extra choice, not a replacement for uploads, and the host refuses requests over 4.5 MB |
| 94 | Pictures are kept by the host for 30 minutes and by browsers for 30 more | Pages open much faster, and withdrawn consent still takes effect within the hour |
| 95 | Every page sends security headers. Scripts inside pages stay allowed, because Next.js needs them on pages that are made ahead | A stricter policy would mean making every page again for each visitor |
| 96 | `effect` and `mysql2` are held at patched versions in `package.json` | The versions that Prisma asks for have known security problems |
| 97 | Pictures and videos are fitted in the browser into boxes of one size. One that would lose more than half is shown whole over a soft copy of itself. Staff can change the fit, zoom and position for each place | Cutting tall phone photos into wide strips made them blurry and the slides uneven |
| 98 | YouTube videos start by themselves, without sound, while they are in view, one at a time. Our cover stays until YouTube has taken its title away, and “Play with sound” opens the full player. Staff can turn this off for a page opening or slide, and it never happens for people who asked for less movement or data | CEVA asked for it, and browsers only allow it without sound |
| 99 | The live orange was darkened just enough for 4.5 to 1 with white and with the page backgrounds. The brighter look is in the theme history | White words on the brighter orange were hard to read, and CEVA agreed |
| 100 | Nothing covers a picture or video unless staff choose it. Words on top get a shade only behind the words, and staff set where it goes and how dark it is. Slides can have no words. Pictures beside words have a clear edge, and every card shadow follows the Theme setting | CEVA found that fixed shades hid its photos and videos |
| 101 | While a YouTube video starts again, our own still covers it for about three seconds | YouTube shows its title and marks after every start, whichever way it repeats |
| 102 | Staff can drag words on top of a picture to any place, in steps of half a hundredth of the free room, with an own place for phones. The place is kept as a share of the free room, not in pixels | Fixed places were too limiting, and a share keeps words inside the picture on every screen |
| 103 | A redirect must lead to something live, and never to another redirect. A live page always wins over a redirect at its address. Capital letters in old addresses do not matter | No loops, no chains and no dead ends when staff save one |
| 104 | A moving carousel has one clock that is only held, never stopped, except by its own Pause button. A big slide is held only by its links and buttons, not by the mouse resting on it | A tap, a resting mouse or a played video used to stop it for good |
| 105 | The photo editor is our own, built on konva and react-konva (MIT). Ready-made editors were a beta with another look (filerobot), paid (pintura) or under a licence that asks for our whole code (imgly) | One calm window that works on phones, with no yearly fee |
| 106 | Backgrounds are removed on the device of whoever edits, with U-2-Netp (Apache 2.0) served from this website. Photos never go to another company | Many photos show children |
| 107 | MODNet, a second model made for people, was tried and left out: in our own test it erased the face of a child in a CEVA photo | A tool that fails on the people CEVA serves must not be here |
| 108 | An edited photo is a new file beside the original, whose name is in the new file's name. Only the latest edit is kept | Going back is always possible, without a new database column |
| 109 | Only an Editor or above can change a photo everywhere. An Author saves a new photo, which needs its own consent decision | An edit can show more or less of a person than was agreed |
| 110 | Maps are Google's own embedded map, which needs no key and no bill. Staff choose the place on an OpenStreetMap map (Leaflet), and see Google's map beside it | CEVA asked for Google Maps. Google's own picker needs a paid account |
| 111 | Place search asks OpenStreetMap from our server, only when staff press Search. Nothing about the person who searches is sent | Free, and within its rules for light use |
| 112 | The map on Contact shows the town, not an office | The addresses CEVA gave do not agree. Staff can move the pin themselves |
| 113 | Any section can carry photos, videos and words placed by hand. Places are shares of the free room, and the section always grows to hold them. On phones they go under the section unless staff choose otherwise | CEVA wants to put anything anywhere, and words must stay readable on small screens |
| 114 | Style in rich text is rebuilt from one allowed value, the side of the text | Nothing else can come through, and no style parser is needed |
| 115 | A reminder that staff removed stays removed, also when the starting content is loaded again | It is theirs to clear |
| 116 | One window for placing by hand serves the page editor, Pictures on pages, and entries such as news and events | Staff learn it once, and it works the same everywhere |
| 117 | Reads from the database and the photo store are tried up to three times when the connection drops, and recently made photo sizes stay in memory. Writes are never repeated, and consent is checked on every request | One lost connection used to leave a hole where a photo should be |
| 118 | The Contact page has a form, and its messages arrive in the inbox | The inbox was empty because no page had a form. The page only had email links |
| 119 | The admin menu has a Map screen for everyone who may publish. A new place is saved at once, in the draft and on the live page, and nothing else on the page changes | The map could only be changed inside the page editor, where staff did not find it |
| 120 | Photos in a gallery open large, one after another. Without scripts they open as plain pictures | Visitors could only see small pictures |
| 121 | The window for choosing a place also has satellite pictures (Esri World Imagery) and Google Street View. Neither needs a paid key. Both are for staff only | Staff can find the right roof from above. Street View has gaps in Uganda, so the window says what an empty picture means |
| 122 | The announcement became a campaign: a pop-up, a bar, or both, with an optional target and amount raised | Asked for by CEVA. Staff type both amounts, because gifts arrive at the bank and the website cannot count them. The pop-up waits a moment, can be closed in three ways, and stays away for the rest of the visit |
| 123 | The large view of a gallery shows the small photo until the large one has loaded, and its dots wrap | On a slow line the screen stayed black, and 18 dots were wider than a phone |
| 124 | Any section can go from edge to edge, and lists can be drawn without boxes or touching each other | CEVA found that everything was forced into cards. It is a setting of every section, so no page needs its own code |
| 125 | Photos and videos in a gallery have a caption, more words and a group that staff type. The buttons above a gallery are made from those groups | No extra screen for categories. Capitals and spaces do not make a second group |
| 126 | The campaign can also stand on a page, and is read from the Campaign screen | One place to change the amounts, so the pop-up and the Donate page always agree |
| 127 | Share buttons open WhatsApp or Facebook only when pressed | Nothing is loaded from them, so they learn nothing about visitors who do not share |
| 128 | The admin home screen shows the real website in a frame without scripts | Staff see what visitors see and go from there to changing it. Without scripts nothing pops up, no visit is counted and it loads faster |
| 129 | One search (Ctrl K) opens screens, starts new things, and finds pages, photos and words written on pages | There are over 20 screens. Staff often know the words they saw, not the page they are on |
| 130 | Each person picks one of four colours for their own admin area. A test checks that every one is readable, in light and dark | A free choice of colour could make text unreadable |
| 131 | The admin uses the Figtree font, served from our own website | Nothing is loaded from a font company. It is one file of 19 KB |
| 132 | The page editor keeps Puck underneath, with our own top bar, section picker, section list and settings tabs | Staff get drawings, plain words and fewer boxes at a time. Page data did not change, so nothing had to be moved |
| 133 | Words are typed on the page only in a section that is already chosen | The first press chooses, as before, so nobody changes words by accident |
| 134 | Delete and Backspace never remove a section. Only its button does | Someone who thinks the cursor is in a text would otherwise lose a whole section |
| 135 | Ready-made sections leave every heading and text empty | They can then never publish something untrue about CEVA |
| 136 | Xhenvolt is credited in the footer, the page details, the structured data, `robots.txt` and `humans.txt`. The name and address are in `src/lib/maker.js` | CEVA asked for it. CEVA stays the publisher, and the author of its news and stories |
| 137 | The browser of the person who uploads a video makes its still. It is kept beside the video, and `Media.hasCover` says that there is one | The host cannot read videos, and the person already has the file, so nothing extra is downloaded. A device that cannot do it uploads the video all the same |
| 138 | A still follows the same consent rule as its video | It shows the same people |
| 139 | Partners have a page of their own and a part on the home page, which stays hidden until the first one is published | CEVA must have each partner's agreement before its name or logo shows |
