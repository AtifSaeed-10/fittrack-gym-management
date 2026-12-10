# FitTrack frontend

The React dashboard uses the FastAPI backend for member, subscription, payment,
and attendance data. The resource pages load members, trainers, membership
plans, subscriptions, payments, and attendance from their corresponding API
endpoints.

## Run locally

1. Start PostgreSQL and the FastAPI backend from `backend`:

   ```powershell
   .\venv\Scripts\Activate.ps1
   uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
   ```

2. From `frontend`, copy `.env.example` to `.env` if needed. Set
   `VITE_API_BASE_URL` to the reachable FastAPI URL (default:
   `http://localhost:8000`).

3. Install frontend dependencies if they are not installed, then start Vite:

   ```powershell
   npm install
   npm run dev
   ```

The backend permits the default Vite development and preview origins. For a
different frontend origin, set `FITTRACK_CORS_ORIGINS` in the backend
environment to a comma-separated list of exact origins and restart FastAPI.

The dashboard and resource pages read backend data. Management forms are not
implemented. The frontend keeps the bearer token in memory only, so a page
reload requires signing in again.
