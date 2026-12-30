# Environment variables

**No env file was present in the project folder when the build began (30 December 2026).** The names below are the conventional ones for the libraries in use. When CEVA's real env file arrives, the code must be changed to match its names.

| Name | Needed | Purpose |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL address used by the app |
| `DIRECT_URL` | No | Unpooled address for migrations |
| `BETTER_AUTH_SECRET` | Yes | Signs login sessions; at least 32 characters |
| `BETTER_AUTH_URL` | Yes | Public address of the site |

## Not provided yet

| Service | Until it is provided |
|---|---|
| Email | Messages print to the console in development. Invitations, password resets and form notifications cannot be sent in production |
| File storage | Uploads are saved in `.local/uploads` in development. Production needs a storage provider |
| Mobile money or card payments | Not shown on the site |
