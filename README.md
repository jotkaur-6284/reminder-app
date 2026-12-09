# Reminder App

Pick a category (Birthday, Anniversary, Interview, Meeting, or your own), set a date and time, and get a push notification on your phone at that time, even when the app is closed.

**Stack:** React (Vite) + React Router, FastAPI, PostgreSQL (SQLite for local), Service Worker + Web Push (VAPID), APScheduler. Frontend on Vercel, backend on Render.

## Run locally

1. **Backend**
   ```
   cd backend
   python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
   pip install -r requirements.txt
   python generate_keys.py          # prints two keys
   cp .env.example .env             # paste the two keys into .env
   uvicorn main:app --reload
   ```
   API docs: http://localhost:8000/docs (uses a local SQLite file if DATABASE_URL is empty).
2. **Frontend** (new terminal)
   ```
   cd frontend
   npm install
   cp .env.example .env             # set VITE_VAPID_PUBLIC_KEY to the PUBLIC key from step 1
   npm run dev
   ```
   Open http://localhost:5173, click **Enable notifications**, add a reminder 1-2 minutes ahead.

## How it works

1. Click "Enable notifications": the browser asks permission, registers `sw.js`, and subscribes to push using our VAPID **public** key.
2. The subscription (endpoint + keys) is saved in PostgreSQL. The id is kept in localStorage and sent as `X-Subscription-Id` (there is no login).
3. Saving a reminder stores its time in **UTC** (the browser converts local time with `toISOString()`).
4. Every 30 seconds APScheduler runs one poller: `sent = false AND remind_at <= now`. For each due reminder, `pywebpush` signs the message with the VAPID **private** key and sends it to the push service.
5. The browser wakes `sw.js`, which shows the notification. A 404/410 from the push service means the subscription is dead and gets deleted.

## Deploy

- **Backend (Render, Web Service):** root `backend`, build `pip install -r requirements.txt`, start `uvicorn main:app --host 0.0.0.0 --port $PORT`. Env vars: `DATABASE_URL` (a Postgres URL), `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `ALLOWED_ORIGINS` (your Vercel URL).
- **Keep it awake:** free Render services sleep when idle and the poller sleeps with them. Create a free monitor (cron-job.org or UptimeRobot) that calls `https://<your-backend>/health` every 5-10 minutes. Check Render's current free-tier limits (including free Postgres expiry), or use another free Postgres such as Neon.
- **Frontend (Vercel):** root `frontend`, env vars `VITE_API_URL` (Render URL) and `VITE_VAPID_PUBLIC_KEY`.
- **Phone:** open the Vercel URL in Chrome (Android) and "Add to Home Screen". On iPhone (iOS 16.4+) push works only after adding to the Home Screen.

## Known limits (be ready to explain these)

- No login: identity is the browser's push subscription. Clearing site data loses reminders.
- Pushes are sent within about 30 seconds of the time. If the server was asleep, they go out late, when it wakes.
- A reminder is marked `sent` before the push is attempted, which prevents double sends but means a failed push is not retried.
