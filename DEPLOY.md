# Deploy Gawala (Neon + API + Play Store)

Local SQLite stays available when `DATABASE_URL` is unset. Production uses **Neon Postgres** + a hosted API + an **Android App Bundle** via EAS.

## 1. Neon cloud database

A **temporary Neon claim project** may already be in repo-root `.env.local` (gitignored).  
Claim it before it expires (~72h) so it becomes your permanent Neon project:

```powershell
npx neonctl claim accept falling-surf-21057779
```

Open the verification URL printed in the terminal, sign in to Neon, and finish claiming.

Tables + seed are applied with:

```powershell
cd D:\dairy-farm\backend
$env:PYTHONPATH='D:\dairy-farm\backend'
D:\dairy-farm\.venv\Scripts\python.exe scripts\init_db.py
```

### Manual Neon (alternative)

1. Create a free project at [console.neon.tech](https://console.neon.tech).
2. Open **Connect** → enable **Pooled connection** → copy the URI.
3. Put it in `.env` or `.env.local` as `DATABASE_URL=...` (never commit).
4. Re-run `scripts\init_db.py` and restart the API.

## 2. Host the API (Render)

The Play Store app cannot talk to your PC. Host FastAPI somewhere public.

1. Push this repo to GitHub.
2. On [render.com](https://render.com): **New → Blueprint** → select the repo (`render.yaml`).
3. Set service env **`DATABASE_URL`** to the same Neon pooled URI.
4. After deploy, note the URL, e.g. `https://gawala-api.onrender.com`.
5. Check `https://YOUR-API/health` → `{"status":"ok"}`.

Update mobile production API URL:

- `mobile/eas.json` → `preview.env.EXPO_PUBLIC_API_URL` and `production.env.EXPO_PUBLIC_API_URL`
- For local Expo testing against the cloud API: `mobile/.env` → `EXPO_PUBLIC_API_URL=https://YOUR-API`

## 3. Play Store (EAS Build + submit)

You need:

- [Expo](https://expo.dev) account  
- [Google Play Console](https://play.google.com/console) developer account (one-time fee)  
- A Play **service account** JSON for `eas submit` (or upload the AAB manually)

### One-time setup

```powershell
cd D:\dairy-farm\mobile
npm install
npx eas-cli login
npx eas init
```

`eas init` writes `extra.eas.projectId` into `app.json`.

Create the first store listing in Play Console (app name **Gawala**, package `com.gawala.dairy`), then either:

**A. Cloud build + manual upload**

```powershell
npx eas build -p android --profile production
```

Download the `.aab` from the Expo dashboard → Play Console → **Internal testing** → upload.

**B. Cloud build + auto submit**

1. Create a Google Cloud service account with Play Console access.
2. Save the JSON as `mobile/play-service-account.json` (gitignored).
3. Run:

```powershell
npx eas build -p android --profile production --auto-submit
```

### Important

- First Play Store release is always **manual review** by Google (hours to days).
- Package id is fixed: `com.gawala.dairy` — do not change after first publish.
- Set the real API URL in `eas.json` **before** the production build, or the installed app will still point at a placeholder.

## Checklist

| Step | Who |
|---|---|
| Neon project + `DATABASE_URL` | You (console or CLI login) |
| Render (or other) API deploy | You (connect GitHub + paste `DATABASE_URL`) |
| Expo login + `eas init` / build | You |
| Play Console + listing + AAB upload | You |
| Code: Postgres support, Docker, EAS config | Done in repo |
