# گوالا (Gawala) — Farm Management

Native **React Native (Expo)** app + **FastAPI** backend for dairy operations: milk, feed/toori, stock, herd, pending payments, and P&L. Bilingual **English / اردو** toggle.

## Stack

| Layer | Tech |
|---|---|
| Mobile | React Native · Expo 58 · React Navigation |
| API | FastAPI · SQLAlchemy · SQLite (local) or **Neon Postgres** (`DATABASE_URL`) |
| Deploy | API → Render (see `render.yaml`); Android → EAS / Play Store — see [DEPLOY.md](./DEPLOY.md) |
| Reports | Server-side averages, per-litre metrics, monthly trends |

## Quick start

### 1. Backend

```powershell
cd D:\dairy-farm
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
cd backend
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

API docs: http://localhost:8000/docs  
Seed data loads automatically on first run.

### 2. Mobile

```powershell
cd D:\dairy-farm\mobile
npm install
npx expo start
```

- Android emulator uses `http://10.0.2.2:8000` automatically  
- Physical device: set `EXPO_PUBLIC_API_URL=http://<your-lan-ip>:8000` before `expo start`

## App tabs

1. **Desk** — income, expenses, net P/L, cost & profit per litre, daily averages, toori month avg, trends  
2. **Milk** — production & sales logs  
3. **Feed** — consumption, toori, stock valuation  
4. **Finance** — pending feed payments, labour/utilities/vet expenses, other income  

## Docs

- [REQUIREMENTS.md](./REQUIREMENTS.md) — product requirements  
- [RELEASE_NOTES.md](./RELEASE_NOTES.md) — versions & stack decisions  
- [requirements.txt](./requirements.txt) — Python API pins  
