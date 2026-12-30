# Decisions

| # | Decision | Why |
|---|---|---|
| 1 | The app lives at the repository root | The folder already held a create-next-app scaffold there |
| 2 | Kept the scaffold's Next.js 16.5.3, Cache Components and Partial Prefetching settings | They suit "cache published content, refresh on publish" |
| 3 | Prisma pinned to 7 | Prisma 8 requires generated TypeScript |
| 4 | All collections share one `Entry` table, with a Zod schema per type | One set of tested code for drafts, versions, trash, search and bulk actions. Adding a collection needs no migration |
| 5 | Draft and published copies are separate columns | Editing can never change the live page |
| 6 | Theme fonts come from a fixed list of system fonts | No font downloads on slow connections, and no CSS injection |
| 7 | Env variable names are provisional | No env file was provided; see `ENVIRONMENT.md` |
| 8 | Ten photos showing children, or people who may be under 18, import as unpublished | Consent is unconfirmed |
| 9 | "Adoption of some children" from the profile is left out | It has a specific legal meaning CEVA should confirm first |
