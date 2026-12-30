# Strategy

## Audiences and goals

| Audience | What they need | Next step on the site |
|---|---|---|
| Donors | Proof, trust, what the money does | Donate |
| Partners and funders | Governance, registration, reports, results | Download the profile, make contact |
| Community members | What help exists and how to reach it | Call, WhatsApp, visit |
| Volunteers | Roles and how to join | Apply |

## Site map

- Home
- About (story, mission, vision, aims, values, team and governance)
- What We Do: one page per programme (6)
- Impact, with Success Stories
- News and Events
- Gallery, Videos
- Get Involved
- Donate
- Resources
- Contact
- Privacy Policy and Child Safeguarding (drafts for CEVA to review)

## Design direction

The logo supplies the palette: a strong blue (about `#1060B0`), magenta from the ring and motto, sun yellow, and the green of the open book. Blue carries text and structure, magenta is kept for giving, and yellow marks emphasis. Warm off-white backgrounds replace the grey template look.

Photography available today is small (1040 x 780) and the strongest images show children whose consent is unconfirmed. The launch design therefore leans on type, colour and the adult community photos at modest sizes, and does not depend on a full-width photo.

Layouts vary by section: a numbered programme list, a results band, an image-and-text pairing, a leadership list. Card grids are used only where items are truly equal.

## What we learned from World Vision

Studied on 30 December 2026 for structure only: the home page, 14 section pages and one story. No wording, figures, stories or pictures were taken.

| What works there | How CEVA uses it |
|---|---|
| One clear request at the top | Opening carousel, one message and one button per slide |
| Each area of work: promise, results, approach, related stories | Each programme page: promise, what CEVA does, a way to help, a carousel of other work |
| A few large numbers with a date or source | Impact numbers with a source line |
| Stories repeated across the site | Cards and Testimonials carousels, once CEVA supplies real ones |
| History told by decade | A short timeline on the About page |
| Every page ends with a next step | A call to action closes the pages |

Left out on purpose: country menus, publication libraries and child sponsorship. CEVA does not offer them.

The second reference, xhenvolt-main.vercel.app, could not be reached from this network, so nothing here claims to follow it yet.

## CMS plan

- Pages are JSON documents of blocks, with a draft and a separate published copy.
- Design tokens live in the database and are printed as CSS variables.
- Repeating content lives in collections, and blocks query those collections.
- Every change is versioned and logged. Bank details have their own stricter path.

## Measures of success

- Staff publish a page without a developer.
- Home page under 1 MB, LCP under 2.5 s on simulated slow 4G, CLS under 0.1.
- No dead links; every old URL redirects.
- After launch: donation page visits, enquiries, profile downloads, volunteer applications.
