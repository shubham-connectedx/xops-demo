from __future__ import annotations

import json
from pathlib import Path

from fastapi.testclient import TestClient

from app.main import create_app
from app.security import compute_signature


def make_client(tmp_path: Path) -> TestClient:
    app = create_app(db_path=tmp_path / "test_xops.db")
    return TestClient(app)


def test_health_and_seeded_apis(tmp_path: Path) -> None:
    client = make_client(tmp_path)

    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["hmac_enabled"] is True

    runs = client.get("/api/runs")
    assert runs.status_code == 200
    data = runs.json()
    assert len(data) >= 3

    triage_id = data[0]["triage_id"]
    triage = client.get(f"/api/triage/{triage_id}")
    assert triage.status_code == 200
    assert triage.json()["id"] == triage_id
    assert len(triage.json()["steps"]) == 4

    insights = client.get("/api/insights")
    assert insights.status_code == 200
    assert insights.json()["summary"]["total_events"] >= 3


def test_github_webhook_rejects_bad_hmac(tmp_path: Path) -> None:
    client = make_client(tmp_path)
    body = json.dumps({"repository": {"full_name": "ConnectedX-AgenticAI/ai-in-devops-demo"}}).encode()
    res = client.post(
        "/webhooks/github",
        content=body,
        headers={"X-GitHub-Event": "workflow_run", "X-Hub-Signature-256": "sha256=invalid"},
    )
    assert res.status_code == 401


def test_github_webhook_valid_hmac_blocks_wildcard_pr(tmp_path: Path) -> None:
    client = make_client(tmp_path)
    payload = {
        "action": "opened",
        "repository": {"full_name": "ConnectedX-AgenticAI/ai-in-devops-demo"},
        "pull_request": {
            "number": 201,
            "title": "Test wildcard policy",
            "body": 'Grant {"Action": "iam:*", "Resource": "*"}',
            "html_url": "https://github.com/ConnectedX-AgenticAI/ai-in-devops-demo/pull/201",
            "head": {"ref": "feat/bad-iam", "sha": "deadbeef1234"},
            "user": {"login": "tester"},
            "merged": False,
        },
    }
    raw = json.dumps(payload).encode("utf-8")
    sig = compute_signature(raw)

    res = client.post(
        "/webhooks/github",
        content=raw,
        headers={
            "Content-Type": "application/json",
            "X-GitHub-Event": "pull_request",
            "X-Hub-Signature-256": sig,
        },
    )
    assert res.status_code == 200
    out = res.json()
    assert out["status"] == "processed"
    assert out["verdict"] == "wildcard_blocked"

    triage = client.get(f"/api/triage/{out['triage_id']}")
    assert triage.status_code == 200
    assert triage.json()["verdict"] == "wildcard_blocked"


def test_simulate_endpoint_creates_run(tmp_path: Path) -> None:
    client = make_client(tmp_path)
    res = client.post("/api/simulate", json={"scenario": "smoke_failure"})
    assert res.status_code == 200
    payload = res.json()
    assert payload["hmac_verified"] is True
    assert payload["triage_id"].startswith("trg-")
