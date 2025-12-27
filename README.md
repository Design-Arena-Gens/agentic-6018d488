# Agentic YouTube Shorts Pipeline

This repository contains a full-stack automation agent that drafts YouTube Shorts scripts with GPT-4o, transforms the narration into narrated vertical videos, queues daily uploads, and publishes them to YouTube automatically via the Data API.

- `agentic/` – Next.js + Tailwind web dashboard, API routes, cron endpoint, and media-generation pipeline.
- Root docs – project overview and ops runbook.

## Capabilities
- Ask GPT-4o-mini for scripted shorts tailored to any niche + CTA
- Convert generated scripts into narrated MP4 shorts with `ffmpeg-static`
- Upload immediately or schedule future slots in Upstash Redis
- Daily Vercel cron hook executes the next due upload
- Full queue + publishing history dashboard

## Quick Start
```bash
cd agentic
npm install
cp .env.example .env.local
# populate OpenAI, Google, Upstash, and optional CRON_SECRET vars
npm run dev
```

> The dashboard lives at `http://localhost:3000` (Next.js App Router).

## Deployment
1. Push env vars to Vercel (`OPENAI_API_KEY`, Google OAuth + refresh token, Upstash credentials, `CRON_SECRET` if locking cron).
2. `vercel deploy --prod --yes --token $VERCEL_TOKEN --name agentic-6018d488`
3. Vercel cron from `vercel.json` triggers `/api/cron` daily at 15:00 UTC.
4. Verify prod endpoint: `curl https://agentic-6018d488.vercel.app`.

## Scheduled Upload Loop
1. Dashboard schedules script payloads into Upstash sorted queue.
2. Cron endpoint pulls next due item, generates audio + video, uploads via `googleapis` client, then stores history.
3. Failed uploads auto-reschedule 1 hour later with surfaced error in UI.

## Manual Uploads
Use the dashboard’s **Upload Right Now** button to bypass scheduling and push immediately.

## Monitoring & Logs
- Vercel function logs capture API + cron executions.
- YouTube API quota/billing visible in Google Cloud console.
- Upstash queue data stored under keys `agentic:queue:*` and `agentic:history`.

## Local Tooling
- `npm run lint` – ESLint (Next.js config)
- `npm run build` – production build
- `npm run dev` – hot reload dev server

## Support Variables
- `YOUTUBE_CHANNEL_ID` – used for validation + logging
- `CRON_SECRET` – optional Bearer token to protect cron route

## Notes
- Ensure Google OAuth client has YouTube Data API scope (`youtube.upload`).
- The ffmpeg drawtext overlay requires `DejaVuSans-Bold.ttf` (present on most Linux distros). Set `FFMPEG_DRAW_TEXT_FONT` if deploying elsewhere.
- Upstash free tier is enough for small daily queues. Adjust storage retention as needed.
