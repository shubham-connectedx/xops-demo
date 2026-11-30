# ConnectedX X-Ops Platform (`v8.2`)

Event-driven ConnectedX X-Ops platform aligned to the **`connectedxinc.com`** visual design system (`#046eb4` Brand Blue, `#f59e3b` Warm Amber, `DM Sans` + `Public Sans`).

```text
GitHub Webhooks (workflow_run / pull_request / check_run)
  -> FastAPI service (HMAC-SHA256 verification + agentic triage/X-Control gates + SQLite store)
  -> JSON REST APIs (/api/runs, /api/insights, /api/triage/{id})
  -> React X-Ops Dashboard (in-app DevOps Live API view + deep links back to GitHub runs/PRs)
```

## Live GitHub Pages Deployment

Automatically built and deployed via [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) on every push to `main`:

- **Live Demo:** https://shubham-connectedx.github.io/xops-demo/
- When deployed statically without a hosted FastAPI URL, the dashboard seamlessly falls back to an in-browser mirror of the FastAPI store so **Automate → DevOps → Launch**, **Simulate webhook**, **X-Control Gates A/B/C**, and **API JSON** work immediately.
- To connect GitHub Pages to a live hosted FastAPI instance, set the repository Actions variable `VITE_API_BASE` (e.g. `https://your-fastapi-service.example.com`) and re-run the workflow.

## Run Full Stack Locally (FastAPI + React)

```powershell
# 1. Build React dashboard (served automatically by FastAPI)
cd frontend
npm ci
npm run build

# 2. Start FastAPI backend + React UI on http://127.0.0.1:8002
cd ../backend
python -m venv .venv
.\.venv\Scripts\pip install -r requirements.txt
.\.venv\Scripts\uvicorn app.main:app --host 127.0.0.1 --port 8002
```

Open `http://127.0.0.1:8002/` (interactive OpenAPI docs at `http://127.0.0.1:8002/docs`).

## Backend Tests

```powershell
cd backend
.\.venv\Scripts\pytest -v
```
