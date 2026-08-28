# Deployment

## Local
npm install
copy .env.example .env
npm start

The browser UI is served by the Vercel/static structure; for local Express hosting add a simple static server if desired, or use `vercel dev`.

## Vercel
Install Vercel CLI:
npm i -g vercel
vercel login
vercel

Set all secrets in Vercel Project Settings > Environment Variables.

## Worker
The durable worker is intentionally separate because long video rendering/generation should not run inside a short-lived serverless request.
Run:
npm run worker
on a persistent worker host.

## Supabase
Run db/schema.sql.

## Security
Do not expose SUPABASE_SERVICE_ROLE_KEY to the browser.
Set a strong ENCRYPTION_KEY.
Use Supabase Auth and RLS before public multi-user launch.
