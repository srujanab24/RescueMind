# RescueMind — Intelligent Emergency Coordination System

A full-stack academic prototype for emergency reporting and human-supervised coordination.

## Included
- React + Vite responsive web application
- FastAPI backend with SQLite by default and PostgreSQL-ready configuration
- Demo role switcher: Citizen, Operator, Rescue Team, Hospital, Admin
- Incident submission, classification assistance, duplicate similarity hints, status updates and audit timeline
- Resource directory with suitability/availability and distance-based recommendation
- OpenStreetMap view links and embedded map
- Simulated notifications only

## Important safety boundary
This is an educational prototype, not an emergency service. It does not contact emergency services, dispatch responders, verify callers, or guarantee location accuracy. All records and notifications are demonstrations. A human operator must review recommendations. Never rely on this application during a real emergency; contact local emergency services directly.

## Requirements
- Node.js 20+ (LTS recommended)
- Python 3.10+
- Windows 10/11, macOS or Linux

## Run on Windows (PowerShell)
Open this folder in VS Code.

### 1. Start backend
```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
uvicorn app.main:app --reload
```
If PowerShell blocks activation, run:
```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
```
Backend: http://127.0.0.1:8000
API docs: http://127.0.0.1:8000/docs

### 2. Start frontend (open a second terminal)
```powershell
cd frontend
npm install
npm run dev
```
Open the URL printed by Vite, normally http://localhost:5173.

## Demo accounts
The role switcher in the left sidebar changes the demo view. No password or real identity verification is used. This is intentional for the local demo only.

## PostgreSQL
The backend uses SQLite automatically. To use PostgreSQL, install a PostgreSQL driver (`psycopg[binary]`) and set `DATABASE_URL` to a SQLAlchemy-compatible PostgreSQL URL before starting the API.

## Deploy
- Frontend: deploy `frontend` to Vercel; set `VITE_API_URL` to the public backend URL (for example `https://your-api.onrender.com`).
- Backend: deploy `backend` to Render as a Python web service with:
  - Build command: `pip install -r requirements.txt`
  - Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
  - Environment variable: `PYTHON_VERSION=3.11.9`
  - Optional `DATABASE_URL` for managed PostgreSQL.
- Configure `CORS_ORIGINS` on backend to the deployed frontend origin.
- Do not publish real personal data, API keys, credentials or sensitive emergency records.

Hosting is not activated by this ZIP. It requires the owner's hosting account authorization and deployment configuration.

## Project structure
```text
RescueMind/
  frontend/
    src/
      App.jsx
      main.jsx
      styles.css
      api.js
    index.html
    package.json
    vite.config.js
  backend/
    app/
      __init__.py
      main.py
      database.py
      models.py
      schemas.py
      services.py
    requirements.txt
    render.yaml
  .gitignore
  README.md
```
