# Progress

**Done:** Phase 0. Neon project linked; database, auth, storage and AI gateway wired into the code.

**In progress:** Phase 1. The production build passes and the app reads from the database. The first migration (20 tables, nothing dropped) is ready but not applied.

**Next:** apply the migration, shadcn/ui, then Phase 2 (admin core).

**Blocked:**
- Migration: the branch already holds Neon's `neon_auth` tables, so the owner must approve it.
- Uploads: the storage bucket is publicly readable.
- AI writing help: needs AI credits on the Neon account.
- Pushing: no GitHub remote is configured in this folder.
