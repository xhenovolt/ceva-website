# Environment variables

The services run on Neon. `neon env pull` writes every variable below into `.env.local`, except `NEON_AUTH_COOKIE_SECRET`, which you create yourself. Never commit `.env` or `.env.local`.

| Name | Purpose |
|---|---|
| `DATABASE_URL` | Pooled PostgreSQL address, used by the app |
| `DATABASE_URL_UNPOOLED` | Direct address, used for migrations |
| `NEON_AUTH_BASE_URL`, `NEON_AUTH_JWKS_URL` | Staff login |
| `NEON_AUTH_COOKIE_SECRET` | Signs session cookies; at least 32 random characters |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_ENDPOINT_URL_S3`, `AWS_REGION` | Media storage |
| `NEON_AI_GATEWAY_BASE_URL`, `NEON_AI_GATEWAY_TOKEN` | Writing help for staff |
| `NEON_BRANCH`, `NEON_BRANCH_ID`, `NEON_FUNCTION_HOST_SUFFIX` | Written by Neon; not used by the app |

## Fill in `.env.local`

1. Install the Neon command line tool and sign in with an account that can open CEVA's project. Signing in lets the tool change every project of that account, so use your own computer.
2. In the project folder, run `neon link` and choose `ceva-website`. Then run `neon env pull`, which writes `.env.local`.
3. Add `NEON_AUTH_COOKIE_SECRET` yourself. Use the same value as the live website only if you have it; another value works, and only means separate sign-ins. This makes one:

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
   ```

If a secret is ever shown to someone who should not have it, make a new one in Neon, change it in Vercel and `.env.local`, and redeploy. Changing `NEON_AUTH_COOKIE_SECRET` may ask staff to sign in again.

`npm run test:services` checks the live database, storage and AI gateway.

`npm run build` first checks that the settings it needs exist. For Vercel, see [DEPLOYMENT.md](DEPLOYMENT.md).

## Known gaps

- **AI gateway:** no model is enabled until the Neon account has AI credits.
- **Login email:** Neon's shared sender is for getting started. Production needs CEVA's own SMTP.
- **Google sign-in:** uses Neon's shared development keys. Create CEVA's own Google OAuth client and enter it in Neon Auth. `https://www.cevacdo.org` is already a trusted domain.
- **Two-factor login:** Neon Auth does not offer it yet.
- **Form notifications and payments:** no provider has been supplied.
