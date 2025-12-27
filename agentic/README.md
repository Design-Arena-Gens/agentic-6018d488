# Agentic Shorts Dashboard

A Next.js App Router project that drafts, schedules, and uploads YouTube Shorts automatically. The app orchestrates OpenAI for script + voice generation, `ffmpeg-static` for MP4 rendering, Upstash Redis for the queue, and the YouTube Data API for publishing.

## Requirements
- Node.js 18+
- OpenAI API key (`OPENAI_API_KEY`)
- Google OAuth client with YouTube Data API access (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`)
- Target channel id (`YOUTUBE_CHANNEL_ID`)
- Upstash Redis REST credentials (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`)
- Optional cron auth token (`CRON_SECRET`) to secure `/api/cron`

## Setup
```bash
cp .env.example .env.local
# fill out credentials
npm install
npm run dev
```

Visit `http://localhost:3000` to access the dashboard.

## Primary Flows
1. **Draft scripts with GPT** – Fill out niche, angle, CTA, then click “Generate with GPT-4o mini”. The assistant returns a hook, script, and hashtag set.
2. **Immediate upload** – “Upload Right Now” posts to YouTube using the generated assets.
3. **Schedule uploads** – Pick a future slot (defaults to next 09:00 local time) and save. Items land in an Upstash sorted queue.
4. **Cron publishing** – Vercel cron invokes `/api/cron` daily (configured in `vercel.json`). The endpoint pulls the next due item, generates audio/video, uploads, logs history, and retries failures after an hour.

## Commands
- `npm run dev` – local development
- `npm run lint` – ESLint (Next.js config)
- `npm run build` – production build (runs type checks + lint)
- `npm start` – run built app

## Deployment Checklist
1. Add all env vars in Vercel project settings.
2. Ensure Upstash Redis is reachable from Vercel.
3. Confirm Google OAuth refresh token is valid for YouTube uploads.
4. Deploy:  
   `vercel deploy --prod --yes --token $VERCEL_TOKEN --name agentic-6018d488`
5. Wait a few seconds, then verify:  
   `curl https://agentic-6018d488.vercel.app`

## Cron Security
Set `CRON_SECRET` in the environment to require `Authorization: Bearer <secret>` on `/api/cron`. Update your Vercel cron job to inject the header via project settings.

## Failure Handling
- Errors during cron uploads surface in the queue list and automatically reschedule one hour later.
- The publishing history log keeps a trace of recent uploads (success or failure) for auditing.

## Customization Ideas
- Swap OpenAI voice model or integrate ElevenLabs for richer narration.
- Replace static background with branded imagery or B-roll.
- Integrate analytics (YouTube API `videos.list` for view counts).
- Provide multi-channel support by storing credentials per queue item.
