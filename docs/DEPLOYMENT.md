# Putting the website online with Vercel

The secret settings are never stored on GitHub, so Vercel must be given them once.

## Settings Vercel needs

Copy these seven from `.env.local`, for the **Production** environment:

| Name | Without it |
|---|---|
| `DATABASE_URL` | Nothing loads |
| `NEON_AUTH_BASE_URL` | Staff cannot sign in |
| `NEON_AUTH_COOKIE_SECRET` | Staff cannot sign in |
| `AWS_ACCESS_KEY_ID` | No pictures |
| `AWS_SECRET_ACCESS_KEY` | No pictures |
| `AWS_ENDPOINT_URL_S3` | No pictures |
| `AWS_REGION` | No pictures. Set it even though Vercel has a value of its own, which is for its servers |

Leave the others out. `DATABASE_URL_UNPOOLED` is only for database changes made from a computer.

1. In Vercel, open the project, then **Settings**, then **Environment Variables**.
2. Add the seven names and values, and choose **Production** only. Mark them as sensitive.
3. Open **Deployments** and redeploy the newest one. Vercel reads settings only when it builds.

If one is missing, the build log lists every missing name. Never paste values into chat, email or GitHub.

## After the first deployment

1. In the Neon console, open **Auth** and add the website's address to the trusted domains. Until then, signing in there is refused.
2. Check that `/api/health` answers `{"ok":true}`.
3. Sign in at `/admin` and open a page.

## Good to know

- The online site and a computer with the same `.env.local` share one database. A change published in one appears in the other's database at once, though the other may show its saved copy for a while.
- Vercel refuses uploads above about 4.5 MB. Large photos are made smaller first, and other files above 4 MB go straight to the storage bucket, so staff do not notice the limit.
- `cevacdo.org` still points to the old hosting. Moving it is a separate step, and must keep the email records (MX, SPF and DKIM) as they are.
- The sitemap, `robots.txt` and the "canonical" address of each page use the production domain Vercel reports. After adding `cevacdo.org`, redeploy so they change to it. Then add the site in Google Search Console and submit `https://cevacdo.org/sitemap.xml`.
- Every address of the old website leads to a page of the new one. The list is in `src/lib/old-addresses.js`.
