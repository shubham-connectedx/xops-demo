from __future__ import annotations

from typing import Literal
from pydantic import BaseModel, Field


EventType = Literal["workflow_run", "pull_request", "check_run"]
GateStatus = Literal["pass", "blocked", "warn"]


class GateCheck(BaseModel):
    gate: str
    rule: str
    status: GateStatus
    detail: str


class TriageStep(BaseModel):
    stage: Literal["detect", "validate", "propose", "merge"]
    title: str
    badge: str
    lines: list[dict[str, str]]


class RunRecord(BaseModel):
    id: str
    event_type: EventType
    repo: str
    workflow_name: str
    branch: str
    commit_sha: str
    actor: str
    conclusion: str
    status: str
    triage_id: str
    verdict: Literal["scoped_pr_ready", "wildcard_blocked", "merged_verified", "monitoring"]
    summary: str
    github_url: str
    pr_url: str | None = None
    created_at: str


class TriageDetail(BaseModel):
    id: str
    run_id: str
    repo: str
    event_type: EventType
    workflow_name: str
    commit_sha: str
    verdict: str
    posture: Literal["AI agents", "AI + engineer", "Engineer-led"]
    autonomy_level: Literal["L1", "L2", "L3", "L4"]
    root_cause: str
    proposed_fix_summary: str
    diff_lines_changed: int
    diff_preview: list[str]
    gates: list[GateCheck]
    steps: list[TriageStep]
    dispatch_status: str
    github_run_url: str
    github_workflow_url: str
    github_pr_url: str | None = None
    created_at: str


class InsightItem(BaseModel):
    id: str
    triage_id: str
    severity: Literal["high", "medium", "info"]
    category: str
    title: str
    recommendation: str
    posture: str
    github_url: str
    created_at: str


class InsightsResponse(BaseModel):
    summary: dict[str, int | float | str]
    insights: list[InsightItem]


class SimulateRequest(BaseModel):
    scenario: Literal["smoke_failure", "wildcard_iam_pr", "drift_check_run"] = Field(
        default="smoke_failure"
    )
