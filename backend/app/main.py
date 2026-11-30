from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Any

from fastapi import FastAPI, Header, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .agent import analyze_github_event
from .models import EventType, InsightsResponse, RunRecord, SimulateRequest, TriageDetail
from .security import compute_signature, verify_github_signature
from .store import InsightsStore

SUPPORTED_EVENTS: set[str] = {"workflow_run", "pull_request", "check_run"}
DEFAULT_REPO = os.getenv("GITHUB_REPO", "ConnectedX-AgenticAI/ai-in-devops-demo")
WORKFLOW_URL = f"https://github.com/{DEFAULT_REPO}/actions/workflows/agent-fix.yml"


def create_app(db_path: Path | str | None = None) -> FastAPI:
    app = FastAPI(
        title="ConnectedX X-Ops Event & Insights API (v8.2)",
        version="8.2.0",
        description="Processes GitHub webhooks (workflow_run, pull_request, check_run) with HMAC-SHA256 verification, runs agentic triage/X-Control validation, and serves JSON REST APIs for the React X-Ops dashboard.",
    )

    cors_raw = os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:8000,http://127.0.0.1:8000",
    )
    origins = [o.strip() for o in cors_raw.split(",") if o.strip()]

    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    store = InsightsStore(db_path=db_path) if db_path else InsightsStore()
    app.state.store = store

    @app.get("/api/health")
    async def health() -> dict[str, Any]:
        return {
            "status": "ok",
            "version": "8.2.0",
            "repo": DEFAULT_REPO,
            "supported_events": sorted(SUPPORTED_EVENTS),
            "hmac_enabled": True,
        }

    @app.post("/webhooks/github")
    async def github_webhook(
        request: Request,
        x_github_event: str | None = Header(default=None, alias="X-GitHub-Event"),
        x_hub_signature_256: str | None = Header(default=None, alias="X-Hub-Signature-256"),
    ) -> dict[str, Any]:
        raw_body = await request.body()

        if not verify_github_signature(raw_body, x_hub_signature_256):
            raise HTTPException(status_code=401, detail="Invalid or missing X-Hub-Signature-256 HMAC signature.")

        if x_github_event == "ping":
            return {"status": "pong", "message": "GitHub webhook verified."}

        if x_github_event not in SUPPORTED_EVENTS:
            return {
                "status": "ignored",
                "event": x_github_event or "unknown",
                "reason": "Only workflow_run, pull_request, and check_run events trigger X-Ops triage.",
            }

        try:
            payload = json.loads(raw_body.decode("utf-8"))
        except json.JSONDecodeError as exc:
            raise HTTPException(status_code=400, detail="Malformed JSON payload.") from exc

        event_type: EventType = x_github_event  # type: ignore[assignment]
        run_rec, triage_rec, insight_rec = await analyze_github_event(event_type, payload)
        app.state.store.save_bundle(run_rec, triage_rec, insight_rec)

        return {
            "status": "processed",
            "run_id": run_rec.id,
            "triage_id": triage_rec.id,
            "verdict": run_rec.verdict,
            "triage_api": f"/api/triage/{triage_rec.id}",
        }

    @app.get("/api/runs", response_model=list[RunRecord])
    async def list_runs(
        limit: int = Query(default=20, ge=1, le=100),
        event_type: EventType | None = Query(default=None),
    ) -> list[RunRecord]:
        return app.state.store.list_runs(limit=limit, event_type=event_type)

    @app.get("/api/insights", response_model=InsightsResponse)
    async def get_insights(limit: int = Query(default=15, ge=1, le=50)) -> InsightsResponse:
        summary, items = app.state.store.list_insights(limit=limit)
        return InsightsResponse(summary=summary, insights=items)

    @app.get("/api/triage/{triage_id}", response_model=TriageDetail)
    async def get_triage(triage_id: str) -> TriageDetail:
        triage = app.state.store.get_triage(triage_id)
        if not triage:
            raise HTTPException(status_code=404, detail=f"Triage record '{triage_id}' not found.")
        return triage

    @app.post("/api/simulate")
    async def simulate_webhook(req: SimulateRequest) -> dict[str, Any]:
        """Sign a realistic GitHub webhook with HMAC-SHA256 and run it through the full ingestion pipeline."""
        if req.scenario == "wildcard_iam_pr":
            event_type: EventType = "pull_request"
            payload: dict[str, Any] = {
                "action": "opened",
                "repository": {"full_name": DEFAULT_REPO},
                "pull_request": {
                    "number": 152,
                    "title": "Add billing worker IAM policy",
                    "body": 'Proposed policy includes {"Action": "iam:*", "Resource": "*"} for debugging',
                    "html_url": f"https://github.com/{DEFAULT_REPO}/pulls",
                    "head": {"ref": "feat/billing-worker-iam", "sha": "e81f4c9a20b4"},
                    "user": {"login": "dev-contributor"},
                    "merged": False,
                },
            }
        elif req.scenario == "drift_check_run":
            event_type = "check_run"
            payload = {
                "repository": {"full_name": DEFAULT_REPO},
                "sender": {"login": "gha-plan"},
                "check_run": {
                    "name": "Terraform Drift Check",
                    "status": "completed",
                    "conclusion": "failure",
                    "head_sha": "c39a77e1b410",
                    "html_url": WORKFLOW_URL,
                    "check_suite": {"head_branch": "main"},
                    "output": {"summary": "Plan exited with code 2: drift detected on security_group egress rule."},
                },
            }
        else:
            event_type = "workflow_run"
            payload = {
                "repository": {"full_name": DEFAULT_REPO},
                "workflow_run": {
                    "name": "Agent Fix · Smoke Verification",
                    "head_branch": "main",
                    "head_sha": "a62b90f3d811",
                    "status": "completed",
                    "conclusion": "failure",
                    "html_url": WORKFLOW_URL,
                    "actor": {"login": "gha-apply"},
                    "display_title": "Smoke probe returned HTTP 504 on /checkout/health",
                },
            }

        raw_bytes = json.dumps(payload).encode("utf-8")
        signature = compute_signature(raw_bytes)
        if not verify_github_signature(raw_bytes, signature):
            raise HTTPException(status_code=500, detail="Internal HMAC self-check failed.")

        run_rec, triage_rec, insight_rec = await analyze_github_event(event_type, payload)
        app.state.store.save_bundle(run_rec, triage_rec, insight_rec)

        return {
            "status": "simulated",
            "hmac_verified": True,
            "event_type": event_type,
            "run": run_rec.model_dump(),
            "triage_id": triage_rec.id,
        }

    # Serve built React dashboard automatically when frontend/dist exists
    frontend_dist = Path(__file__).resolve().parent.parent.parent / "frontend" / "dist"
    if frontend_dist.is_dir():
        app.mount("/", StaticFiles(directory=str(frontend_dist), html=True), name="frontend")

    return app


app = create_app()
