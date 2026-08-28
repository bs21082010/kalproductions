# AI Movie Studio V4 — Production Cloud Build

This is the honest production architecture for the next stage.

Included:
- Vercel-ready API/frontend
- Supabase durable schema
- encrypted provider-secret storage on the server
- Admin/API-key portal
- project persistence
- durable job records
- master-command orchestration
- usage/limits dashboard
- activity/QC console
- worker process with durable job claiming
- cloud-ready asset schema

IMPORTANT: provider adapters are deliberately NOT faked. The worker fails loudly for unimplemented provider stages. To make real generation work, implement and test each provider adapter against its current official API, then connect it to the worker.

For production:
1. Run db/schema.sql in Supabase.
2. Set environment variables.
3. Deploy frontend/API to Vercel.
4. Run worker/index.js on a persistent worker host (not a Vercel serverless function).
5. Add Supabase Auth + RLS before multi-user access.
6. Add R2/S3 upload adapter and signed URLs for assets.
7. Add provider adapters/webhooks for the exact models you use.
8. Add FFmpeg rendering worker on a persistent compute service.
9. Rotate any previously exposed API credentials.
