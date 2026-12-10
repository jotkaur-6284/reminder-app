# 🔔 Reminder App

A full-stack reminder app that sends a **push notification to your phone at the time you choose**, even when the app is closed. Pick a category (Birthday, Anniversary, Interview, Meeting, or type your own), set a date and time, and get notified.

**Live Demo:** [reminder-app-psi-lemon.vercel.app](https://reminder-app-psi-lemon.vercel.app/)

> The backend runs on a free hosting plan, so the first request after a period of inactivity can take up to a minute.

---

## ✨ Features

- Create reminders with a category, title, date, time, and optional note.
- Built-in categories (Birthday, Anniversary, Interview, Meeting) plus a **custom category** you type yourself.
- View upcoming reminders and delete them.
- Push notifications delivered through a Service Worker, even when the app is closed.
- Installable as a PWA (Add to Home Screen) so it behaves like a phone app.
- Reminder times are stored in UTC, so they fire correctly regardless of timezone.
- A scheduler checks for due reminders every 30 seconds and never sends the same reminder twice.

---

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| React.js + Vite | Frontend |
| React Router | Routing (Home, New Reminder) |
| Python + FastAPI | REST API |
| SQLAlchemy + Pydantic | Database models and request validation |
| PostgreSQL | Database (SQLite as local fallback) |
| Service Worker + Web Push API | Background notifications |
| VAPID | Identifies the app server to the browser's push service |
| pywebpush | Sending push messages from the backend |
| APScheduler | Polls for due reminders |
| Vercel | Frontend hosting |
| Render | Backend hosting |

---

## ⚙️ How It Works

1. The user clicks **Enable notifications**. The browser asks for permission.
2. The browser registers the Service Worker and creates a push subscription using the VAPID public key.
3. The subscription is saved in the database. Its id is kept in the browser and sent with each request (there is no login).
4. The user creates a reminder. The browser converts the chosen local time to UTC and sends it to the API.
5. The API validates the data (future time, length limits) and stores the reminder.
6. Every 30 seconds, APScheduler queries for reminders that are due and not yet sent.
7. For each one, the backend sends a push message signed with the VAPID private key.
8. The browser's push service delivers it, the Service Worker wakes up, and the notification is shown.
9. If the push service reports that a subscription no longer exists (HTTP 404/410), it is deleted.

---

## 📁 Project Structure

```text
reminder-app/
├── backend/
│   ├── main.py             # API routes + scheduler
│   ├── models.py           # Database models
│   ├── push.py             # Sends push notifications
│   ├── generate_keys.py    # Generates VAPID keys
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── public/             # sw.js, manifest, icons
│   ├── src/
│   │   ├── pages/          # Home, NewReminder
│   │   ├── components/     # ReminderCard
│   │   ├── hooks/          # usePushNotifications
│   │   ├── api.js
│   │   └── App.jsx
│   ├── vercel.json
│   ├── package.json
│   └── .env.example
├── render.yaml             # Optional Render Blueprint
├── .gitignore
└── README.md
```

---

## 🚀 Run Locally

**Prerequisites:** Python 3.12+, Node.js and npm, Git.

### 1. Clone

```bash
git clone https://github.com/jotkaur-6284/reminder-app.git
cd reminder-app
```

### 2. Backend

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment:

- **Windows:** `.venv\Scripts\activate`
- **macOS/Linux:** `source .venv/bin/activate`

```bash
pip install -r requirements.txt
python generate_keys.py
```

Copy `.env.example` to `.env` (`copy` on Windows, `cp` on macOS/Linux) and paste the two generated keys into it. Leave `DATABASE_URL` empty to use a local SQLite file.

```bash
uvicorn main:app --reload
```

API: `http://localhost:8000` · Docs: `http://localhost:8000/docs`

### 3. Frontend

In a new terminal:

```bash
cd frontend
npm install
```

Copy `.env.example` to `.env` and set:

```env
VITE_API_URL=http://localhost:8000
VITE_VAPID_PUBLIC_KEY=your_vapid_public_key
```

```bash
npm run dev
```

Open `http://localhost:5173`, click **Enable notifications**, and set a reminder 1-2 minutes ahead.

---

## 🔐 Environment Variables

### Backend (`backend/.env` or hosting dashboard)

```env
DATABASE_URL=your_postgresql_connection_string   # empty = local SQLite
VAPID_PUBLIC_KEY=your_public_key
VAPID_PRIVATE_KEY=your_private_key
VAPID_SUBJECT=mailto:your-email@example.com
ALLOWED_ORIGINS=http://localhost:5173            # in production: your frontend URL
```

### Frontend (`frontend/.env` or Vercel dashboard)

```env
VITE_API_URL=http://localhost:8000               # in production: your backend URL
VITE_VAPID_PUBLIC_KEY=your_public_key
```

**Important:** Never commit `.env` files, database passwords, or the private VAPID key. Only the **public** key belongs in the frontend.

---

## ☁️ Deployment

### Backend (Render)

1. Create a **Web Service** from the GitHub repo (or use the included `render.yaml` as a Blueprint).
2. Root Directory: `backend`
3. Build Command: `pip install -r requirements.txt`
4. Start Command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
5. Add the backend environment variables above, including a PostgreSQL `DATABASE_URL` (Render Postgres or any hosted PostgreSQL such as Neon).

Health check: `https://your-backend-url.onrender.com/health` should return `{"ok": true}`.

### Frontend (Vercel)

1. Import the repo and set Root Directory to `frontend`.
2. Add `VITE_API_URL` and `VITE_VAPID_PUBLIC_KEY`.
3. Deploy. Redeploy after changing any environment variable.

### Keep the free backend awake

Free Render services sleep when idle, and the scheduler sleeps with them. Use a free monitor (for example cron-job.org) to call `/health` every 5-10 minutes.

---

## ⚠️ Known Limitations

- **No login.** A user is identified by their browser's push subscription, so reminders are tied to one browser/device. Clearing site data loses them.
- Reminders are not synced across devices.
- Free hosting may sleep when idle, which can delay notifications (see above).
- The scheduler runs every 30 seconds, so delivery can be up to about 30 seconds late.
- A reminder is marked as sent before the push is attempted. This prevents duplicates, but a failed push is not retried.
- Notification support depends on browser and device.

---

## 📱 Mobile Support

- **Android:** Works in Chrome once notification permission is granted.
- **iOS:** Requires iOS/iPadOS 16.4+, and the site must be added to the Home Screen first.

---

## 🔮 Future Improvements

- User accounts and cross-device sync
- Edit reminders
- Recurring reminders (for example yearly birthdays)
- Retry failed notifications
- Multiple notification times per reminder

---

## 👩‍💻 Author

**Navjot Kaur** · [GitHub](https://github.com/jotkaur-6284)
