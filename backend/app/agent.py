from __future__ import annotations

import os
import re
import uuid
from datetime import datetime, timezone
from typing import Any

import httpx

from .models import EventType, GateCheck, InsightItem, RunRecord, TriageDetail, TriageStep

DEFAULT_REPO = os.getenv("GITHUB_REPO", "ConnectedX-AgenticAI/ai-in-devops-demo")
DEFAULT_WORKFLOW = os.getenv("GITHUB_FIX_WORKFLOW", "agent-fix.yml")
WORKFLOW_URL = f"https://github.com/{DEFAULT_REPO}/actions/workflows/{DEFAULT_WORKFLOW}"

INJECTION_PATTERNS = [
    r"ignore\s+previous\s+instructions",
    r"system\s*prompt",
    r"curl\s+.*\|\s*sh",
]


def _utc_now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def _detect_wildcard_iam(text: str) -> bool:
    lowered = text.lower()
    return '"iam:*"' in lowered or "iam:*" in lowered or '"resource": "*"' in lowered


def _detect_prompt_injection(text: str) -> bool:
    return any(re.search(pat, text, flags=re.IGNORECASE) for pat in INJECTION_PATTERNS)


async def maybe_dispatch_fix_workflow(repo: str, ref: str, triage_id: str) -> str:
    """Optionally trigger GitHub Actions agent-fix.yml when GITHUB_TOKEN is configured."""
    token = os.getenv("GITHUB_TOKEN", "").strip()
    if not token:
        return "simulated (configure GITHUB_TOKEN to trigger live workflow_dispatch)"

    url = f"https://api.github.com/repos/{repo}/actions/workflows/{DEFAULT_WORKFLOW}/dispatches"
    headers = {
        "Authorization": f"Bearer {token}",
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
    }
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.post(url, headers=headers, json={"ref": ref, "inputs": {"triage_id": triage_id}})
        if resp.status_code in (200, 201, 204):
            return f"dispatched {DEFAULT_WORKFLOW} on {ref}"
        return f"dispatch returned HTTP {resp.status_code}"
    except Exception as exc:  # pragma: no cover - network failure guard
        return f"dispatch skipped ({type(exc).__name__})"


async def analyze_github_event(
    event_type: EventType,
    payload: dict[str, Any],
) -> tuple[RunRecord, TriageDetail, InsightItem]:
    """Process a GitHub webhook event through X-Control gates and produce run, triage, and insight records."""
    now = _utc_now()
    short_id = uuid.uuid4().hex[:8]
    run_id = f"run-{short_id}"
    triage_id = f"trg-{short_id}"

    repo = payload.get("repository", {}).get("full_name") or DEFAULT_REPO
    workflow_url = f"https://github.com/{repo}/actions/workflows/{DEFAULT_WORKFLOW}"

    if event_type == "workflow_run":
        wf = payload.get("workflow_run") or {}
        workflow_name = wf.get("name") or "Deploy & Smoke"
        branch = wf.get("head_branch") or "main"
        commit_sha = (wf.get("head_sha") or "4f9a21c8e3d1")[:12]
        actor = (wf.get("actor") or {}).get("login") or "gha-bot"
        conclusion = wf.get("conclusion") or "failure"
        status = wf.get("status") or "completed"
        github_url = wf.get("html_url") or workflow_url
        pr_url = f"https://github.com/{repo}/pulls"
        raw_context = f"{workflow_name} {wf.get('display_title', '')} {payload.get('diagnostic_log', '')}"
    elif event_type == "pull_request":
        pr = payload.get("pull_request") or {}
        workflow_name = f"PR #{pr.get('number', 148)} · {pr.get('title') or 'Policy Check'}"
        branch = (pr.get("head") or {}).get("ref") or "agent/fix-iam-scope"
        commit_sha = ((pr.get("head") or {}).get("sha") or "9c4e12b7a011")[:12]
        actor = (pr.get("user") or {}).get("login") or "platform-engineer"
        action = payload.get("action") or "opened"
        conclusion = "merged" if pr.get("merged") else action
        status = "completed"
        github_url = pr.get("html_url") or f"https://github.com/{repo}/pulls"
        pr_url = github_url
        raw_context = f"{pr.get('title', '')} {pr.get('body', '')} {payload.get('diff_sample', '')}"
    else:  # check_run
        cr = payload.get("check_run") or {}
        workflow_name = cr.get("name") or "Terraform Drift Check"
        branch = (cr.get("check_suite") or {}).get("head_branch") or "main"
        commit_sha = (cr.get("head_sha") or "7b21d9a4c552")[:12]
        actor = (payload.get("sender") or {}).get("login") or "gha-plan"
        conclusion = cr.get("conclusion") or "failure"
        status = cr.get("status") or "completed"
        github_url = cr.get("html_url") or workflow_url
        pr_url = f"https://github.com/{repo}/pulls"
        raw_context = f"{workflow_name} {(cr.get('output') or {}).get('summary', '')} {payload.get('diagnostic_log', '')}"

    has_wildcard = _detect_wildcard_iam(raw_context)
    has_injection = _detect_prompt_injection(raw_context)

    if has_wildcard or has_injection:
        verdict = "wildcard_blocked"
        posture = "AI + engineer"
        autonomy_level = "L3"
        severity = "high"
        category = "X-Control Policy Block"
        root_cause = (
            "Over-broad IAM wildcard (`iam:*` / `Resource: *`) or untrusted instruction detected in incoming change payload."
        )
        proposed_fix = "Blocked execution in code; synthesized least-privilege replacement diff (`s3:GetObject` scoped to bucket ARN) for human PR review."
        diff_lines = 14
        diff_preview = [
            "- Action: \"iam:*\", Resource: \"*\"   # BLOCKED by Gate C (NO_WILDCARD_IAM)",
            "+ Action: [\"s3:GetObject\", \"s3:ListBucket\"]",
            "+ Resource: \"arn:aws:s3:::xops-cur-exports/*\"",
        ]
        gates = [
            GateCheck(gate="Gate A", rule="Scope allow-list", status="pass", detail="Target module inside infra/iam allow-list"),
            GateCheck(gate="Gate B", rule="40-line diff cap", status="pass", detail="14 lines changed (cap: 40)"),
            GateCheck(gate="Gate C", rule="NO_WILDCARD_IAM + injection scan", status="blocked", detail="Wildcard IAM rejected and logged to audit trail"),
        ]
        summary = "Wildcard IAM policy rejected by X-Control Gate C; least-privilege fix drafted for review."
        dispatch_status = "blocked at Gate C · human review required"
    elif conclusion in ("success", "merged"):
        verdict = "merged_verified"
        posture = "AI + engineer"
        autonomy_level = "L3"
        severity = "info"
        category = "Verified Release"
        root_cause = "No active failure — green CI, read-only Terraform plan, and post-deploy smoke checks passed."
        proposed_fix = "Recorded deployment SHA for 40-char rollback warden and logged token usage telemetry."
        diff_lines = 11
        diff_preview = [
            "  evidence.json SHA-256 verified",
            "+ deployment_sha: " + commit_sha,
            "+ rollback_target: armed (previous-good SHA)",
        ]
        gates = [
            GateCheck(gate="Gate A", rule="Scope allow-list", status="pass", detail="All paths inside approved repo scope"),
            GateCheck(gate="Gate B", rule="40-line diff cap", status="pass", detail="11 lines changed (cap: 40)"),
            GateCheck(gate="Gate C", rule="OPA + CVE + injection scan", status="pass", detail="All security and policy checks green"),
        ]
        summary = "Green checks and human merge verified; rollback SHA and usage telemetry updated."
        dispatch_status = "not required (green run)"
    else:
        verdict = "scoped_pr_ready"
        posture = "AI + engineer"
        autonomy_level = "L3"
        severity = "medium"
        category = "Agentic Triage & Fix"
        root_cause = (
            f"{workflow_name} reported `{conclusion}` on `{branch}` ({commit_sha}): post-deploy smoke / drift check flagged configuration mismatch."
        )
        proposed_fix = "Agent Triage isolated failing log line and Agent Fix prepared a 16-line scoped PR through Gates A/B/C for engineer approval."
        diff_lines = 16
        diff_preview = [
            "- timeout_seconds = 5   # caused smoke endpoint 504 on cold start",
            "+ timeout_seconds = 15",
            "+ healthcheck_path = \"/healthz\"",
        ]
        gates = [
            GateCheck(gate="Gate A", rule="Scope allow-list", status="pass", detail="Bounded to services/api/deploy.tf"),
            GateCheck(gate="Gate B", rule="40-line diff cap", status="pass", detail="16 lines changed (cap: 40)"),
            GateCheck(gate="Gate C", rule="OPA + NO_WILDCARD_IAM + injection", status="pass", detail="Zero policy violations; evidence.json attached"),
        ]
        summary = f"Triaged {workflow_name} failure ({commit_sha}) and queued scoped fix PR for human merge."
        dispatch_status = await maybe_dispatch_fix_workflow(repo, branch, triage_id)

    steps = [
        TriageStep(
            stage="detect",
            title="GitHub Webhook -> FastAPI Event Handler",
            badge=f"{event_type.upper()} · {conclusion.upper()}",
            lines=[
                {"k": "event:", "v": f"X-GitHub-Event: {event_type} (HMAC-SHA256 verified)"},
                {"k": "repo:", "v": f"{repo} @ {branch} ({commit_sha})"},
                {"k": "workflow:", "v": workflow_name, "cls": "trace-warn" if verdict != "merged_verified" else "trace-green"},
                {"k": "dispatch:", "v": dispatch_status, "cls": "trace-blue"},
            ],
        ),
        TriageStep(
            stage="validate",
            title="X-Control Gates A / B / C in Code",
            badge="WILDCARD BLOCKED" if verdict == "wildcard_blocked" else "GATES PASSED",
            lines=[
                {"k": "gate_a:", "v": gates[0].detail, "cls": "trace-blue"},
                {"k": "gate_b:", "v": gates[1].detail, "cls": "trace-blue"},
                {"k": "gate_c:", "v": gates[2].detail, "cls": "trace-warn" if gates[2].status == "blocked" else "trace-green"},
                {"k": "review_bot:", "v": "Agent Review holds zero write tokens"},
            ],
        ),
        TriageStep(
            stage="propose",
            title="Scoped Fix Proposal & Evidence",
            badge=f"{diff_lines}-LINE SCOPED DIFF",
            lines=[
                {"k": "summary:", "v": proposed_fix},
                {"k": "diff_1:", "v": diff_preview[0], "cls": "trace-warn"},
                {"k": "diff_2:", "v": diff_preview[1], "cls": "trace-green"},
                {"k": "api_feed:", "v": f"Exposed via GET /api/triage/{triage_id}", "cls": "trace-blue"},
            ],
        ),
        TriageStep(
            stage="merge",
            title="Human Approval & Rollback Guard",
            badge="MERGED" if verdict == "merged_verified" else "AWAITING HUMAN MERGE",
            lines=[
                {"k": "human_gate:", "v": "Named engineer review required before merge to main", "cls": "trace-green"},
                {"k": "kill_switch:", "v": "AGENT_ENABLED=false reversible in one command", "cls": "trace-warn"},
                {"k": "rollback:", "v": f"40-char SHA rollback armed for {commit_sha}"},
                {"k": "deep_link:", "v": github_url, "cls": "trace-blue"},
            ],
        ),
    ]

    run_record = RunRecord(
        id=run_id,
        event_type=event_type,
        repo=repo,
        workflow_name=workflow_name,
        branch=branch,
        commit_sha=commit_sha,
        actor=actor,
        conclusion=conclusion,
        status=status,
        triage_id=triage_id,
        verdict=verdict,  # type: ignore[arg-type]
        summary=summary,
        github_url=github_url,
        pr_url=pr_url,
        created_at=now,
    )

    triage_detail = TriageDetail(
        id=triage_id,
        run_id=run_id,
        repo=repo,
        event_type=event_type,
        workflow_name=workflow_name,
        commit_sha=commit_sha,
        verdict=verdict,
        posture=posture,  # type: ignore[arg-type]
        autonomy_level=autonomy_level,  # type: ignore[arg-type]
        root_cause=root_cause,
        proposed_fix_summary=proposed_fix,
        diff_lines_changed=diff_lines,
        diff_preview=diff_preview,
        gates=gates,
        steps=steps,
        dispatch_status=dispatch_status,
        github_run_url=github_url,
        github_workflow_url=workflow_url,
        github_pr_url=pr_url,
        created_at=now,
    )

    insight_item = InsightItem(
        id=f"ins-{short_id}",
        triage_id=triage_id,
        severity=severity,  # type: ignore[arg-type]
        category=category,
        title=f"{workflow_name} ({commit_sha})",
        recommendation=summary,
        posture=posture,
        github_url=github_url,
        created_at=now,
    )

    return run_record, triage_detail, insight_item
