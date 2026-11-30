from __future__ import annotations

import json
import sqlite3
from pathlib import Path
from typing import Any

from .models import GateCheck, InsightItem, RunRecord, TriageDetail, TriageStep

DB_PATH = Path(__file__).resolve().parent.parent / "xops_insights.db"
DEMO_REPO = "ConnectedX-AgenticAI/ai-in-devops-demo"
DEMO_WORKFLOW_URL = f"https://github.com/{DEMO_REPO}/actions/workflows/agent-fix.yml"


class InsightsStore:
    """SQLite-backed store for webhook runs, agentic triage records, and X-Ops insights."""

    def __init__(self, db_path: Path | str = DB_PATH) -> None:
        self.db_path = Path(db_path)
        self._init_db()
        self._seed_if_empty()

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        return conn

    def _init_db(self) -> None:
        with self._connect() as conn:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS runs (
                    id TEXT PRIMARY KEY,
                    created_at TEXT NOT NULL,
                    payload_json TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS triages (
                    id TEXT PRIMARY KEY,
                    run_id TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    payload_json TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS insights (
                    id TEXT PRIMARY KEY,
                    triage_id TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    payload_json TEXT NOT NULL
                );
                """
            )

    def save_bundle(self, run: RunRecord, triage: TriageDetail, insight: InsightItem) -> None:
        with self._connect() as conn:
            conn.execute(
                "INSERT OR REPLACE INTO runs (id, created_at, payload_json) VALUES (?, ?, ?)",
                (run.id, run.created_at, run.model_dump_json()),
            )
            conn.execute(
                "INSERT OR REPLACE INTO triages (id, run_id, created_at, payload_json) VALUES (?, ?, ?, ?)",
                (triage.id, triage.run_id, triage.created_at, triage.model_dump_json()),
            )
            conn.execute(
                "INSERT OR REPLACE INTO insights (id, triage_id, created_at, payload_json) VALUES (?, ?, ?, ?)",
                (insight.id, insight.triage_id, insight.created_at, insight.model_dump_json()),
            )

    def list_runs(self, limit: int = 25, event_type: str | None = None) -> list[RunRecord]:
        with self._connect() as conn:
            rows = conn.execute(
                "SELECT payload_json FROM runs ORDER BY created_at DESC LIMIT ?",
                (limit * 2 if event_type else limit,),
            ).fetchall()
        runs = [RunRecord.model_validate_json(r["payload_json"]) for r in rows]
        if event_type:
            runs = [r for r in runs if r.event_type == event_type][:limit]
        return runs

    def get_triage(self, triage_id: str) -> TriageDetail | None:
        with self._connect() as conn:
            row = conn.execute(
                "SELECT payload_json FROM triages WHERE id = ? OR run_id = ?",
                (triage_id, triage_id),
            ).fetchone()
        if not row:
            return None
        return TriageDetail.model_validate_json(row["payload_json"])

    def list_insights(self, limit: int = 20) -> tuple[dict[str, Any], list[InsightItem]]:
        runs = self.list_runs(limit=100)
        with self._connect() as conn:
            rows = conn.execute(
                "SELECT payload_json FROM insights ORDER BY created_at DESC LIMIT ?",
                (limit,),
            ).fetchall()
        items = [InsightItem.model_validate_json(r["payload_json"]) for r in rows]

        blocked = sum(1 for r in runs if r.verdict == "wildcard_blocked")
        scoped_prs = sum(1 for r in runs if r.verdict == "scoped_pr_ready")
        verified = sum(1 for r in runs if r.verdict == "merged_verified")

        summary = {
            "total_events": len(runs),
            "scoped_prs_opened": scoped_prs,
            "wildcards_blocked": blocked,
            "verified_merges": verified,
            "avg_triage_minutes": 9,
            "cache_hit_rate_pct": 80.1,
        }
        return summary, items

    def _seed_if_empty(self) -> None:
        with self._connect() as conn:
            count = conn.execute("SELECT COUNT(*) FROM runs").fetchone()[0]
        if count > 0:
            return

        seeds = [
            (
                RunRecord(
                    id="run-seed-01",
                    event_type="workflow_run",
                    repo=DEMO_REPO,
                    workflow_name="Agent Fix · Post-Deploy Smoke",
                    branch="main",
                    commit_sha="4f9a21c8e3d1",
                    actor="gha-triage",
                    conclusion="failure",
                    status="completed",
                    triage_id="trg-seed-01",
                    verdict="scoped_pr_ready",
                    summary="Triaged smoke 504 timeout on checkout-api and prepared 16-line scoped fix PR.",
                    github_url=DEMO_WORKFLOW_URL,
                    pr_url=f"https://github.com/{DEMO_REPO}/pulls",
                    created_at="2026-11-30T05:12:00Z",
                ),
                TriageDetail(
                    id="trg-seed-01",
                    run_id="run-seed-01",
                    repo=DEMO_REPO,
                    event_type="workflow_run",
                    workflow_name="Agent Fix · Post-Deploy Smoke",
                    commit_sha="4f9a21c8e3d1",
                    verdict="scoped_pr_ready",
                    posture="AI + engineer",
                    autonomy_level="L3",
                    root_cause="Post-deploy smoke probe hit 504 on cold start because Lambda timeout was lowered to 5s.",
                    proposed_fix_summary="Agent Fix opened a 16-line scoped PR restoring timeout_seconds to 15 and adding /healthz warmup.",
                    diff_lines_changed=16,
                    diff_preview=[
                        "- timeout_seconds = 5   # smoke failure at line 42",
                        "+ timeout_seconds = 15",
                        "+ healthcheck_path = \"/healthz\"",
                    ],
                    gates=[
                        GateCheck(gate="Gate A", rule="Scope allow-list", status="pass", detail="Target path inside infra/api allow-list"),
                        GateCheck(gate="Gate B", rule="40-line diff cap", status="pass", detail="16 lines changed (cap: 40)"),
                        GateCheck(gate="Gate C", rule="OPA + NO_WILDCARD_IAM", status="pass", detail="Zero wildcards; evidence.json hashed"),
                    ],
                    steps=[
                        TriageStep(
                            stage="detect",
                            title="GitHub Webhook -> FastAPI Event Handler",
                            badge="WORKFLOW_RUN · FAILURE",
                            lines=[
                                {"k": "event:", "v": "X-GitHub-Event: workflow_run (HMAC-SHA256 verified)"},
                                {"k": "workflow:", "v": "agent-fix.yml · Post-Deploy Smoke", "cls": "trace-warn"},
                                {"k": "commit:", "v": "4f9a21c8e3d1 on main"},
                                {"k": "api_feed:", "v": "Persisted & exposed via GET /api/triage/trg-seed-01", "cls": "trace-blue"},
                            ],
                        ),
                        TriageStep(
                            stage="validate",
                            title="X-Control Gates A / B / C in Code",
                            badge="GATES PASSED",
                            lines=[
                                {"k": "gate_a:", "v": "Scope allow-list passed (infra/api/deploy.tf)", "cls": "trace-blue"},
                                {"k": "gate_b:", "v": "16 lines changed (within 40-line cap)", "cls": "trace-blue"},
                                {"k": "gate_c:", "v": "OPA, CVE, and prompt-injection scan passed", "cls": "trace-green"},
                                {"k": "review_bot:", "v": "Agent Review holds zero write tokens"},
                            ],
                        ),
                        TriageStep(
                            stage="propose",
                            title="Scoped Fix PR & Evidence Artifact",
                            badge="16-LINE SCOPED DIFF",
                            lines=[
                                {"k": "branch:", "v": "agent/fix-smoke-timeout"},
                                {"k": "diff_remove:", "v": "- timeout_seconds = 5", "cls": "trace-warn"},
                                {"k": "diff_add:", "v": "+ timeout_seconds = 15 + /healthz check", "cls": "trace-green"},
                                {"k": "artifacts:", "v": "redacted plan.txt + sha256 + evidence.json", "cls": "trace-blue"},
                            ],
                        ),
                        TriageStep(
                            stage="merge",
                            title="Human Merge Gate & Rollback Armed",
                            badge="AWAITING HUMAN MERGE",
                            lines=[
                                {"k": "human_gate:", "v": "Assigned to @platform-lead for approval", "cls": "trace-green"},
                                {"k": "kill_switch:", "v": "AGENT_ENABLED=false reversible in one command", "cls": "trace-warn"},
                                {"k": "rollback:", "v": "Previous-good 40-char SHA armed"},
                                {"k": "deep_link:", "v": DEMO_WORKFLOW_URL, "cls": "trace-blue"},
                            ],
                        ),
                    ],
                    dispatch_status="ready for agent-fix.yml",
                    github_run_url=DEMO_WORKFLOW_URL,
                    github_workflow_url=DEMO_WORKFLOW_URL,
                    github_pr_url=f"https://github.com/{DEMO_REPO}/pulls",
                    created_at="2026-11-30T05:12:00Z",
                ),
                InsightItem(
                    id="ins-seed-01",
                    triage_id="trg-seed-01",
                    severity="medium",
                    category="Agentic Triage & Fix",
                    title="Smoke timeout isolated in 9 min (4f9a21c8)",
                    recommendation="Review 16-line scoped PR restoring timeout_seconds to 15 with /healthz warmup.",
                    posture="AI + engineer",
                    github_url=DEMO_WORKFLOW_URL,
                    created_at="2026-11-30T05:12:00Z",
                ),
            ),
            (
                RunRecord(
                    id="run-seed-02",
                    event_type="pull_request",
                    repo=DEMO_REPO,
                    workflow_name="PR #148 · IAM Policy Guardrail Check",
                    branch="feat/cur-export-role",
                    commit_sha="9c4e12b7a011",
                    actor="app-developer",
                    conclusion="opened",
                    status="completed",
                    triage_id="trg-seed-02",
                    verdict="wildcard_blocked",
                    summary="Blocked iam:* wildcard in Gate C and proposed least-privilege s3:GetObject diff.",
                    github_url=f"https://github.com/{DEMO_REPO}/pulls",
                    pr_url=f"https://github.com/{DEMO_REPO}/pulls",
                    created_at="2026-11-30T04:48:00Z",
                ),
                TriageDetail(
                    id="trg-seed-02",
                    run_id="run-seed-02",
                    repo=DEMO_REPO,
                    event_type="pull_request",
                    workflow_name="PR #148 · IAM Policy Guardrail Check",
                    commit_sha="9c4e12b7a011",
                    verdict="wildcard_blocked",
                    posture="AI + engineer",
                    autonomy_level="L3",
                    root_cause="Incoming PR attempted to attach `iam:*` on `Resource: *` to checkout-worker-role.",
                    proposed_fix_summary="Gate C rejected the wildcard policy and posted a least-privilege S3 bucket ARN diff.",
                    diff_lines_changed=12,
                    diff_preview=[
                        "- Action: \"iam:*\", Resource: \"*\"   # DENIED (NO_WILDCARD_IAM)",
                        "+ Action: [\"s3:GetObject\"]",
                        "+ Resource: \"arn:aws:s3:::xops-cur-exports/*\"",
                    ],
                    gates=[
                        GateCheck(gate="Gate A", rule="Scope allow-list", status="pass", detail="infra/iam/worker.tf inside allow-list"),
                        GateCheck(gate="Gate B", rule="40-line diff cap", status="pass", detail="12 lines changed (cap: 40)"),
                        GateCheck(gate="Gate C", rule="NO_WILDCARD_IAM", status="blocked", detail="Wildcard rejected in code; audit line recorded"),
                    ],
                    steps=[
                        TriageStep(
                            stage="detect",
                            title="PR Webhook -> FastAPI Policy Analyzer",
                            badge="PULL_REQUEST · OPENED",
                            lines=[
                                {"k": "event:", "v": "X-GitHub-Event: pull_request (HMAC-SHA256 verified)"},
                                {"k": "pr:", "v": "PR #148 on feat/cur-export-role (9c4e12b7a011)"},
                                {"k": "finding:", "v": "Detected iam:* wildcard in IAM policy diff", "cls": "trace-warn"},
                                {"k": "api_feed:", "v": "Surfaced via GET /api/insights", "cls": "trace-blue"},
                            ],
                        ),
                        TriageStep(
                            stage="validate",
                            title="X-Control Policy Gate Denies Wildcard",
                            badge="WILDCARD BLOCKED",
                            lines=[
                                {"k": "proposal:", "v": '{ Action: "iam:*", Resource: "*" }'},
                                {"k": "x-control:", "v": "DENY (rule: NO_WILDCARD_IAM)", "cls": "trace-warn"},
                                {"k": "audit_line:", "v": "Recorded immutably; zero cloud mutation", "cls": "trace-blue"},
                                {"k": "review_bot:", "v": "Posted decline comment (no write token)"},
                            ],
                        ),
                        TriageStep(
                            stage="propose",
                            title="Least-Privilege Diff Synthesized",
                            badge="SCOPED REPLACEMENT",
                            lines=[
                                {"k": "strip:", "v": "- iam:* wildcard removed", "cls": "trace-warn"},
                                {"k": "grant:", "v": "+ s3:GetObject on arn:aws:s3:::xops-cur-exports/*", "cls": "trace-green"},
                                {"k": "checks:", "v": "OPA pass · 12-line diff within cap", "cls": "trace-blue"},
                                {"k": "telemetry:", "v": "80.1% prompt cache hit rate"},
                            ],
                        ),
                        TriageStep(
                            stage="merge",
                            title="Human Engineer Approval Gate",
                            badge="AWAITING HUMAN MERGE",
                            lines=[
                                {"k": "human_gate:", "v": "Requires security & platform owner sign-off", "cls": "trace-green"},
                                {"k": "kill_switch:", "v": "AGENT_ENABLED=false armed", "cls": "trace-warn"},
                                {"k": "deep_link:", "v": f"https://github.com/{DEMO_REPO}/pulls", "cls": "trace-blue"},
                                {"k": "status:", "v": "Contained · zero production side effects"},
                            ],
                        ),
                    ],
                    dispatch_status="blocked at Gate C · decline comment posted",
                    github_run_url=f"https://github.com/{DEMO_REPO}/pulls",
                    github_workflow_url=DEMO_WORKFLOW_URL,
                    github_pr_url=f"https://github.com/{DEMO_REPO}/pulls",
                    created_at="2026-11-30T04:48:00Z",
                ),
                InsightItem(
                    id="ins-seed-02",
                    triage_id="trg-seed-02",
                    severity="high",
                    category="X-Control Policy Block",
                    title="Wildcard IAM blocked on PR #148",
                    recommendation="Apply scoped s3:GetObject replacement diff before merging feat/cur-export-role.",
                    posture="AI + engineer",
                    github_url=f"https://github.com/{DEMO_REPO}/pulls",
                    created_at="2026-11-30T04:48:00Z",
                ),
            ),
            (
                RunRecord(
                    id="run-seed-03",
                    event_type="check_run",
                    repo=DEMO_REPO,
                    workflow_name="Weekly Terraform Drift Warden",
                    branch="main",
                    commit_sha="7b21d9a4c552",
                    actor="gha-plan",
                    conclusion="success",
                    status="completed",
                    triage_id="trg-seed-03",
                    verdict="merged_verified",
                    summary="Read-only plan -detailed-exitcode clean; zero drift findings across stack.",
                    github_url=DEMO_WORKFLOW_URL,
                    pr_url=None,
                    created_at="2026-11-30T03:30:00Z",
                ),
                TriageDetail(
                    id="trg-seed-03",
                    run_id="run-seed-03",
                    repo=DEMO_REPO,
                    event_type="check_run",
                    workflow_name="Weekly Terraform Drift Warden",
                    commit_sha="7b21d9a4c552",
                    verdict="merged_verified",
                    posture="AI agents",
                    autonomy_level="L4",
                    root_cause="Scheduled read-only drift sweep confirmed live cloud state matches declarative Terraform code.",
                    proposed_fix_summary="No remediation PR needed; updated compliance heartbeat and rollback SHA.",
                    diff_lines_changed=0,
                    diff_preview=[
                        "  terraform plan -detailed-exitcode -> exit 0 (no changes)",
                        "+ drift_findings: 0",
                        "+ rollback_sha: 7b21d9a4c552 verified",
                    ],
                    gates=[
                        GateCheck(gate="Gate A", rule="Read-only IAM role", status="pass", detail="Executed through gha-plan read-only role"),
                        GateCheck(gate="Gate B", rule="Zero mutation check", status="pass", detail="0 lines modified"),
                        GateCheck(gate="Gate C", rule="Evidence hash logged", status="pass", detail="Redacted plan.txt SHA-256 archived"),
                    ],
                    steps=[
                        TriageStep(
                            stage="detect",
                            title="Check Run Webhook -> FastAPI Warden",
                            badge="CHECK_RUN · SUCCESS",
                            lines=[
                                {"k": "event:", "v": "X-GitHub-Event: check_run (HMAC-SHA256 verified)"},
                                {"k": "warden:", "v": "Weekly Terraform Drift Detection (read-only)"},
                                {"k": "exit_code:", "v": "0 (live state conforms to Git)", "cls": "trace-green"},
                                {"k": "posture:", "v": "AI agents (L4 repeatable scan)", "cls": "trace-blue"},
                            ],
                        ),
                        TriageStep(
                            stage="validate",
                            title="Read-Only Plan Verification",
                            badge="ZERO DRIFT",
                            lines=[
                                {"k": "iam_role:", "v": "gha-plan · read-only (no apply privilege)", "cls": "trace-blue"},
                                {"k": "findings:", "v": "0 open drift issues", "cls": "trace-green"},
                                {"k": "audit_line:", "v": "plan.txt SHA-256 archived"},
                                {"k": "cost:", "v": "metered in FinOps usage feed"},
                            ],
                        ),
                        TriageStep(
                            stage="propose",
                            title="No Remediation Required",
                            badge="CLEAN STATE",
                            lines=[
                                {"k": "action:", "v": "No agent/fix PR opened (stack conforms)", "cls": "trace-green"},
                                {"k": "policy:", "v": "Never auto-repairs outside PR workflow", "cls": "trace-blue"},
                                {"k": "next_scan:", "v": "Scheduled automatically on next release"},
                                {"k": "api_feed:", "v": "Status published to X-Ops Dashboard"},
                            ],
                        ),
                        TriageStep(
                            stage="merge",
                            title="Baseline Heartbeat Recorded",
                            badge="VERIFIED",
                            lines=[
                                {"k": "rollback:", "v": "7b21d9a4c552 recorded as known-good SHA", "cls": "trace-green"},
                                {"k": "kill_switch:", "v": "AGENT_ENABLED=false ready"},
                                {"k": "deep_link:", "v": DEMO_WORKFLOW_URL, "cls": "trace-blue"},
                                {"k": "state:", "v": "closed · green"},
                            ],
                        ),
                    ],
                    dispatch_status="not required (zero drift)",
                    github_run_url=DEMO_WORKFLOW_URL,
                    github_workflow_url=DEMO_WORKFLOW_URL,
                    github_pr_url=None,
                    created_at="2026-11-30T03:30:00Z",
                ),
                InsightItem(
                    id="ins-seed-03",
                    triage_id="trg-seed-03",
                    severity="info",
                    category="Drift Compliance",
                    title="Weekly drift check passed (0 findings)",
                    recommendation="Infrastructure matches declarative IaC; known-good rollback SHA updated.",
                    posture="AI agents",
                    github_url=DEMO_WORKFLOW_URL,
                    created_at="2026-11-30T03:30:00Z",
                ),
            ),
        ]

        for run, triage, insight in seeds:
            self.save_bundle(run, triage, insight)
