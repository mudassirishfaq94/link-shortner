# Deploy to Vercel (frontend) + Render (backend) + Supabase (Postgres)

This guide shows how to deploy the URL shortener with a free stack: static frontend on Vercel, Node.js backend on Render, and a managed Postgres database on Supabase.

## Overview
- Frontend: Vercel serves `/public` as a static site
- Backend: Render runs `server.js` (Node.js/Express)
- Database: Supabase Postgres (via `pg` driver)
- API traffic: Vercel rewrites `/api/*` to Render backend (see `vercel.json`)

## 1) Prepare the repository
- Ensure the following files exist:
  - `vercel.json` (rewrites `/api/*` to your Render backend URL)
  - `.env.production` (sample values; these will be set as environment variables on Render)
  - `start.js`, `server.js`, `db.js` (already updated for Postgres + SQLite fallback)
  - `package.json` includes dependencies: `pg`, `cors`, `express`, etc.

## 2) Create Supabase project
1. Sign up at https://supabase.com and create a new project.
2. In Project Settings → Database, copy the connection string (URI) for Node/Postgres.
3. Save the connection string securely; it will be used as `DATABASE_URL`.
4. Initialize the schema:

```sql
CREATE TABLE IF NOT EXISTS links (
  code TEXT PRIMARY KEY,
  long_url TEXT NOT NULL,
  click_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

Notes:
- We connect via `pg` directly; no RLS or Supabase client needed.
- Free tier is sufficient for basic usage.

## 3) Deploy backend to Render
1. Create a new Web Service at https://render.com/
2. Connect your repository or use "Public Git repository".
3. Specify environment:
   - Runtime: Node
   - Build Command: `npm install`
   - Start Command: `npm run start` (or `node server.js`)
4. Add Environment Variables:
   - `NODE_ENV=production`
   - `DATABASE_URL=<your Supabase connection string>`
   - `DATABASE_SSL=true`
   - `BASE_URL=https://<your-render-service>.onrender.com`
   - `CORS_ORIGIN=https://<your-vercel-project>.vercel.app`
   - Optional: `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX_REQUESTS`
5. Save & deploy. After the service is live, note the Render URL.

## 4) Deploy frontend to Vercel
1. Create a new Vercel project from your repository.
2. No build step is needed for a static site.
3. Ensure `vercel.json` contains:

```json
{
  "rewrites": [
    { "source": "/api/:path*", "destination": "https://<your-render-service>.onrender.com/api/:path*" }
  ]
}
```

4. Deploy. Your Vercel domain will be something like `https://<your-project>.vercel.app`.
5. Optionally, add a custom domain on Vercel.

## 5) Verify end-to-end
- Open your Vercel site.
- Shorten a URL (optionally provide a custom code).
- Copy and open the short URL; it should redirect.
- Check the stats section; click count should auto-refresh and increment.

## 6) Troubleshooting
- 403 or CORS errors: Ensure `CORS_ORIGIN` on Render includes your Vercel domain.
- 500 errors on `/api/*`: Check Render logs, confirm `DATABASE_URL` is correct and reachable, and `DATABASE_SSL=true` is set.
- Slow or failed redirects: Verify the `links` table exists in Supabase and that the service can connect.
- Frontend cannot reach API: Confirm Vercel rewrites are configured and pointing to your Render backend.

## 7) Security & maintenance
- Rotate `SESSION_SECRET` and keep Supabase credentials safe.
- Monitor Render logs and Supabase dashboard for usage and errors.
- Consider adding rate limiting by setting `RATE_LIMIT_*` env vars and middleware if needed.

You are now set with a free-tier friendly deployment using Vercel + Render + Supabase.