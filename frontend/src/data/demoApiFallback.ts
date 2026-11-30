import type {
  EventType,
  HealthResponse,
  InsightItem,
  InsightsResponse,
  RunRecord,
  SimulateResponse,
  SimulationScenario,
  TriageDetail,
} from "../api";

const DEMO_REPO = "ConnectedX-AgenticAI/ai-in-devops-demo";
const WORKFLOW_URL = `https://github.com/${DEMO_REPO}/actions/workflows/agent-fix.yml`;
const PULLS_URL = `https://github.com/${DEMO_REPO}/pulls`;

interface Bundle {
  run: RunRecord;
  triage: TriageDetail;
  insight: InsightItem;
}

const INITIAL_BUNDLES: Bundle[] = [
  {
    run: {
      id: "run-seed-01",
      event_type: "workflow_run",
      repo: DEMO_REPO,
      workflow_name: "Agent Fix · Post-Deploy Smoke",
      branch: "main",
      commit_sha: "4f9a21c8e3d1",
      actor: "gha-triage",
      conclusion: "failure",
      status: "completed",
      triage_id: "trg-seed-01",
      verdict: "scoped_pr_ready",
      summary:
        "Triaged smoke 504 timeout on checkout-api and prepared 16-line scoped fix PR.",
      github_url: WORKFLOW_URL,
      pr_url: PULLS_URL,
      created_at: "2026-11-30T05:12:00Z",
    },
    triage: {
      id: "trg-seed-01",
      run_id: "run-seed-01",
      repo: DEMO_REPO,
      event_type: "workflow_run",
      workflow_name: "Agent Fix · Post-Deploy Smoke",
      commit_sha: "4f9a21c8e3d1",
      verdict: "scoped_pr_ready",
      posture: "AI + engineer",
      autonomy_level: "L3",
      root_cause:
        "Post-deploy smoke probe hit 504 on cold start because Lambda timeout was lowered to 5s.",
      proposed_fix_summary:
        "Agent Fix opened a 16-line scoped PR restoring timeout_seconds to 15 and adding /healthz warmup.",
      diff_lines_changed: 16,
      diff_preview: [
        "- timeout_seconds = 5   # smoke failure at line 42",
        "+ timeout_seconds = 15",
        '+ healthcheck_path = "/healthz"',
      ],
      gates: [
        {
          gate: "Gate A",
          rule: "Scope allow-list",
          status: "pass",
          detail: "Target path inside infra/api allow-list",
        },
        {
          gate: "Gate B",
          rule: "40-line diff cap",
          status: "pass",
          detail: "16 lines changed (cap: 40)",
        },
        {
          gate: "Gate C",
          rule: "OPA + NO_WILDCARD_IAM",
          status: "pass",
          detail: "Zero wildcards; evidence.json hashed",
        },
      ],
      steps: [
        {
          stage: "detect",
          title: "GitHub Webhook -> FastAPI Event Handler",
          badge: "WORKFLOW_RUN · FAILURE",
          lines: [
            {
              k: "event:",
              v: "X-GitHub-Event: workflow_run (HMAC-SHA256 verified)",
            },
            {
              k: "workflow:",
              v: "agent-fix.yml · Post-Deploy Smoke",
              cls: "trace-warn",
            },
            { k: "commit:", v: "4f9a21c8e3d1 on main" },
            {
              k: "api_feed:",
              v: "Persisted & exposed via GET /api/triage/trg-seed-01",
              cls: "trace-blue",
            },
          ],
        },
        {
          stage: "validate",
          title: "X-Control Gates A / B / C in Code",
          badge: "GATES PASSED",
          lines: [
            {
              k: "gate_a:",
              v: "Scope allow-list passed (infra/api/deploy.tf)",
              cls: "trace-blue",
            },
            {
              k: "gate_b:",
              v: "16 lines changed (within 40-line cap)",
              cls: "trace-blue",
            },
            {
              k: "gate_c:",
              v: "OPA, CVE, and prompt-injection scan passed",
              cls: "trace-green",
            },
            { k: "review_bot:", v: "Agent Review holds zero write tokens" },
          ],
        },
        {
          stage: "propose",
          title: "Scoped Fix PR & Evidence Artifact",
          badge: "16-LINE SCOPED DIFF",
          lines: [
            { k: "branch:", v: "agent/fix-smoke-timeout" },
            { k: "diff_remove:", v: "- timeout_seconds = 5", cls: "trace-warn" },
            {
              k: "diff_add:",
              v: "+ timeout_seconds = 15 + /healthz check",
              cls: "trace-green",
            },
            {
              k: "artifacts:",
              v: "redacted plan.txt + sha256 + evidence.json",
              cls: "trace-blue",
            },
          ],
        },
        {
          stage: "merge",
          title: "Human Merge Gate & Rollback Armed",
          badge: "AWAITING HUMAN MERGE",
          lines: [
            {
              k: "human_gate:",
              v: "Assigned to @platform-lead for approval",
              cls: "trace-green",
            },
            {
              k: "kill_switch:",
              v: "AGENT_ENABLED=false reversible in one command",
              cls: "trace-warn",
            },
            { k: "rollback:", v: "Previous-good 40-char SHA armed" },
            { k: "deep_link:", v: WORKFLOW_URL, cls: "trace-blue" },
          ],
        },
      ],
      dispatch_status: "ready for agent-fix.yml",
      github_run_url: WORKFLOW_URL,
      github_workflow_url: WORKFLOW_URL,
      github_pr_url: PULLS_URL,
      created_at: "2026-11-30T05:12:00Z",
    },
    insight: {
      id: "ins-seed-01",
      triage_id: "trg-seed-01",
      severity: "medium",
      category: "Agentic Triage & Fix",
      title: "Smoke timeout isolated in 9 min (4f9a21c8)",
      recommendation:
        "Review 16-line scoped PR restoring timeout_seconds to 15 with /healthz warmup.",
      posture: "AI + engineer",
      github_url: WORKFLOW_URL,
      created_at: "2026-11-30T05:12:00Z",
    },
  },
  {
    run: {
      id: "run-seed-02",
      event_type: "pull_request",
      repo: DEMO_REPO,
      workflow_name: "PR #148 · IAM Policy Guardrail Check",
      branch: "feat/cur-export-role",
      commit_sha: "9c4e12b7a011",
      actor: "app-developer",
      conclusion: "opened",
      status: "completed",
      triage_id: "trg-seed-02",
      verdict: "wildcard_blocked",
      summary:
        "Blocked iam:* wildcard in Gate C and proposed least-privilege s3:GetObject diff.",
      github_url: PULLS_URL,
      pr_url: PULLS_URL,
      created_at: "2026-11-30T04:48:00Z",
    },
    triage: {
      id: "trg-seed-02",
      run_id: "run-seed-02",
      repo: DEMO_REPO,
      event_type: "pull_request",
      workflow_name: "PR #148 · IAM Policy Guardrail Check",
      commit_sha: "9c4e12b7a011",
      verdict: "wildcard_blocked",
      posture: "AI + engineer",
      autonomy_level: "L3",
      root_cause:
        "Incoming PR attempted to attach iam:* on Resource: * to checkout-worker-role.",
      proposed_fix_summary:
        "Gate C rejected the wildcard policy and posted a least-privilege S3 bucket ARN diff.",
      diff_lines_changed: 12,
      diff_preview: [
        '- Action: "iam:*", Resource: "*"   # DENIED (NO_WILDCARD_IAM)',
        '+ Action: ["s3:GetObject"]',
        '+ Resource: "arn:aws:s3:::xops-cur-exports/*"',
      ],
      gates: [
        {
          gate: "Gate A",
          rule: "Scope allow-list",
          status: "pass",
          detail: "infra/iam/worker.tf inside allow-list",
        },
        {
          gate: "Gate B",
          rule: "40-line diff cap",
          status: "pass",
          detail: "12 lines changed (cap: 40)",
        },
        {
          gate: "Gate C",
          rule: "NO_WILDCARD_IAM",
          status: "blocked",
          detail: "Wildcard rejected in code; audit line recorded",
        },
      ],
      steps: [
        {
          stage: "detect",
          title: "PR Webhook -> FastAPI Policy Analyzer",
          badge: "PULL_REQUEST · OPENED",
          lines: [
            {
              k: "event:",
              v: "X-GitHub-Event: pull_request (HMAC-SHA256 verified)",
            },
            {
              k: "pr:",
              v: "PR #148 on feat/cur-export-role (9c4e12b7a011)",
            },
            {
              k: "finding:",
              v: "Detected iam:* wildcard in IAM policy diff",
              cls: "trace-warn",
            },
            {
              k: "api_feed:",
              v: "Surfaced via GET /api/insights",
              cls: "trace-blue",
            },
          ],
        },
        {
          stage: "validate",
          title: "X-Control Policy Gate Denies Wildcard",
          badge: "WILDCARD BLOCKED",
          lines: [
            { k: "proposal:", v: '{ Action: "iam:*", Resource: "*" }' },
            {
              k: "x-control:",
              v: "DENY (rule: NO_WILDCARD_IAM)",
              cls: "trace-warn",
            },
            {
              k: "audit_line:",
              v: "Recorded immutably; zero cloud mutation",
              cls: "trace-blue",
            },
            {
              k: "review_bot:",
              v: "Posted decline comment (no write token)",
            },
          ],
        },
        {
          stage: "propose",
          title: "Least-Privilege Diff Synthesized",
          badge: "SCOPED REPLACEMENT",
          lines: [
            { k: "strip:", v: "- iam:* wildcard removed", cls: "trace-warn" },
            {
              k: "grant:",
              v: "+ s3:GetObject on arn:aws:s3:::xops-cur-exports/*",
              cls: "trace-green",
            },
            {
              k: "checks:",
              v: "OPA pass · 12-line diff within cap",
              cls: "trace-blue",
            },
            { k: "telemetry:", v: "80.1% prompt cache hit rate" },
          ],
        },
        {
          stage: "merge",
          title: "Human Engineer Approval Gate",
          badge: "AWAITING HUMAN MERGE",
          lines: [
            {
              k: "human_gate:",
              v: "Requires security & platform owner sign-off",
              cls: "trace-green",
            },
            {
              k: "kill_switch:",
              v: "AGENT_ENABLED=false armed",
              cls: "trace-warn",
            },
            { k: "deep_link:", v: PULLS_URL, cls: "trace-blue" },
            { k: "status:", v: "Contained · zero production side effects" },
          ],
        },
      ],
      dispatch_status: "blocked at Gate C · decline comment posted",
      github_run_url: PULLS_URL,
      github_workflow_url: WORKFLOW_URL,
      github_pr_url: PULLS_URL,
      created_at: "2026-11-30T04:48:00Z",
    },
    insight: {
      id: "ins-seed-02",
      triage_id: "trg-seed-02",
      severity: "high",
      category: "X-Control Policy Block",
      title: "Wildcard IAM blocked on PR #148",
      recommendation:
        "Apply scoped s3:GetObject replacement diff before merging feat/cur-export-role.",
      posture: "AI + engineer",
      github_url: PULLS_URL,
      created_at: "2026-11-30T04:48:00Z",
    },
  },
  {
    run: {
      id: "run-seed-03",
      event_type: "check_run",
      repo: DEMO_REPO,
      workflow_name: "Weekly Terraform Drift Warden",
      branch: "main",
      commit_sha: "7b21d9a4c552",
      actor: "gha-plan",
      conclusion: "success",
      status: "completed",
      triage_id: "trg-seed-03",
      verdict: "merged_verified",
      summary:
        "Read-only plan -detailed-exitcode clean; zero drift findings across stack.",
      github_url: WORKFLOW_URL,
      pr_url: null,
      created_at: "2026-11-30T03:30:00Z",
    },
    triage: {
      id: "trg-seed-03",
      run_id: "run-seed-03",
      repo: DEMO_REPO,
      event_type: "check_run",
      workflow_name: "Weekly Terraform Drift Warden",
      commit_sha: "7b21d9a4c552",
      verdict: "merged_verified",
      posture: "AI agents",
      autonomy_level: "L4",
      root_cause:
        "Scheduled read-only drift sweep confirmed live cloud state matches declarative Terraform code.",
      proposed_fix_summary:
        "No remediation PR needed; updated compliance heartbeat and rollback SHA.",
      diff_lines_changed: 0,
      diff_preview: [
        "  terraform plan -detailed-exitcode -> exit 0 (no changes)",
        "+ drift_findings: 0",
        "+ rollback_sha: 7b21d9a4c552 verified",
      ],
      gates: [
        {
          gate: "Gate A",
          rule: "Read-only IAM role",
          status: "pass",
          detail: "Executed through gha-plan read-only role",
        },
        {
          gate: "Gate B",
          rule: "Zero mutation check",
          status: "pass",
          detail: "0 lines modified",
        },
        {
          gate: "Gate C",
          rule: "Evidence hash logged",
          status: "pass",
          detail: "Redacted plan.txt SHA-256 archived",
        },
      ],
      steps: [
        {
          stage: "detect",
          title: "Check Run Webhook -> FastAPI Warden",
          badge: "CHECK_RUN · SUCCESS",
          lines: [
            {
              k: "event:",
              v: "X-GitHub-Event: check_run (HMAC-SHA256 verified)",
            },
            {
              k: "warden:",
              v: "Weekly Terraform Drift Detection (read-only)",
            },
            {
              k: "exit_code:",
              v: "0 (live state conforms to Git)",
              cls: "trace-green",
            },
            {
              k: "posture:",
              v: "AI agents (L4 repeatable scan)",
              cls: "trace-blue",
            },
          ],
        },
        {
          stage: "validate",
          title: "Read-Only Plan Verification",
          badge: "ZERO DRIFT",
          lines: [
            {
              k: "iam_role:",
              v: "gha-plan · read-only (no apply privilege)",
              cls: "trace-blue",
            },
            { k: "findings:", v: "0 open drift issues", cls: "trace-green" },
            { k: "audit_line:", v: "plan.txt SHA-256 archived" },
            { k: "cost:", v: "metered in FinOps usage feed" },
          ],
        },
        {
          stage: "propose",
          title: "No Remediation Required",
          badge: "CLEAN STATE",
          lines: [
            {
              k: "action:",
              v: "No agent/fix PR opened (stack conforms)",
              cls: "trace-green",
            },
            {
              k: "policy:",
              v: "Never auto-repairs outside PR workflow",
              cls: "trace-blue",
            },
            {
              k: "next_scan:",
              v: "Scheduled automatically on next release",
            },
            { k: "api_feed:", v: "Status published to X-Ops Dashboard" },
          ],
        },
        {
          stage: "merge",
          title: "Baseline Heartbeat Recorded",
          badge: "VERIFIED",
          lines: [
            {
              k: "rollback:",
              v: "7b21d9a4c552 recorded as known-good SHA",
              cls: "trace-green",
            },
            { k: "kill_switch:", v: "AGENT_ENABLED=false ready" },
            { k: "deep_link:", v: WORKFLOW_URL, cls: "trace-blue" },
            { k: "state:", v: "closed · green" },
          ],
        },
      ],
      dispatch_status: "not required (zero drift)",
      github_run_url: WORKFLOW_URL,
      github_workflow_url: WORKFLOW_URL,
      github_pr_url: null,
      created_at: "2026-11-30T03:30:00Z",
    },
    insight: {
      id: "ins-seed-03",
      triage_id: "trg-seed-03",
      severity: "info",
      category: "Drift Compliance",
      title: "Weekly drift check passed (0 findings)",
      recommendation:
        "Infrastructure matches declarative IaC; known-good rollback SHA updated.",
      posture: "AI agents",
      github_url: WORKFLOW_URL,
      created_at: "2026-11-30T03:30:00Z",
    },
  },
];

let bundles: Bundle[] = [...INITIAL_BUNDLES];
let seq = 4;

export function fallbackHealth(): HealthResponse {
  return {
    status: "ok",
    version: "8.2.0",
    repo: DEMO_REPO,
    supported_events: ["check_run", "pull_request", "workflow_run"],
    hmac_enabled: true,
  };
}

export function fallbackRuns(
  eventType?: EventType | "all",
  limit = 20
): RunRecord[] {
  const list =
    eventType && eventType !== "all"
      ? bundles.filter((b) => b.run.event_type === eventType)
      : bundles;
  return list.slice(0, limit).map((b) => b.run);
}

export function fallbackInsights(limit = 12): InsightsResponse {
  const runs = bundles.map((b) => b.run);
  return {
    summary: {
      total_events: runs.length,
      scoped_prs_opened: runs.filter((r) => r.verdict === "scoped_pr_ready")
        .length,
      wildcards_blocked: runs.filter((r) => r.verdict === "wildcard_blocked")
        .length,
      verified_merges: runs.filter((r) => r.verdict === "merged_verified")
        .length,
      avg_triage_minutes: 9,
      cache_hit_rate_pct: 80.1,
    },
    insights: bundles.slice(0, limit).map((b) => b.insight),
  };
}

export function fallbackTriage(triageId: string): TriageDetail {
  const found = bundles.find(
    (b) => b.triage.id === triageId || b.run.id === triageId
  );
  return (found || bundles[0]).triage;
}

export function fallbackSimulate(
  scenario: SimulationScenario
): SimulateResponse {
  const suffix = `${seq++}${Math.random().toString(16).slice(2, 7)}`;
  const now = new Date().toISOString();
  const runId = `run-${suffix}`;
  const triageId = `trg-${suffix}`;
  const insightId = `ins-${suffix}`;

  let bundle: Bundle;

  if (scenario === "wildcard_iam_pr") {
    bundle = {
      run: {
        id: runId,
        event_type: "pull_request",
        repo: DEMO_REPO,
        workflow_name: "PR #152 · Add billing worker IAM policy",
        branch: "feat/billing-worker-iam",
        commit_sha: "e81f4c9a20b4",
        actor: "dev-contributor",
        conclusion: "opened",
        status: "completed",
        triage_id: triageId,
        verdict: "wildcard_blocked",
        summary:
          "Wildcard IAM policy rejected by X-Control Gate C; least-privilege fix drafted for review.",
        github_url: PULLS_URL,
        pr_url: PULLS_URL,
        created_at: now,
      },
      triage: {
        id: triageId,
        run_id: runId,
        repo: DEMO_REPO,
        event_type: "pull_request",
        workflow_name: "PR #152 · Add billing worker IAM policy",
        commit_sha: "e81f4c9a20b4",
        verdict: "wildcard_blocked",
        posture: "AI + engineer",
        autonomy_level: "L3",
        root_cause:
          "Over-broad IAM wildcard (iam:* / Resource: *) detected in incoming PR policy payload.",
        proposed_fix_summary:
          "Blocked execution in code; synthesized least-privilege replacement diff (s3:GetObject scoped to bucket ARN) for human PR review.",
        diff_lines_changed: 14,
        diff_preview: [
          '- Action: "iam:*", Resource: "*" # BLOCKED by Gate C (NO_WILDCARD_IAM)',
          '+ Action: ["s3:GetObject", "s3:ListBucket"]',
          '+ Resource: "arn:aws:s3:::xops-cur-exports/*"',
        ],
        gates: [
          {
            gate: "Gate A",
            rule: "Scope allow-list",
            status: "pass",
            detail: "Target module inside infra/iam allow-list",
          },
          {
            gate: "Gate B",
            rule: "40-line diff cap",
            status: "pass",
            detail: "14 lines changed (cap: 40)",
          },
          {
            gate: "Gate C",
            rule: "NO_WILDCARD_IAM + injection scan",
            status: "blocked",
            detail: "Wildcard IAM rejected and logged to audit trail",
          },
        ],
        steps: [
          {
            stage: "detect",
            title: "GitHub Webhook -> FastAPI Event Handler",
            badge: "PULL_REQUEST · OPENED",
            lines: [
              {
                k: "event:",
                v: "X-GitHub-Event: pull_request (HMAC-SHA256 verified)",
              },
              {
                k: "repo:",
                v: `${DEMO_REPO} @ feat/billing-worker-iam (e81f4c9a20b4)`,
              },
              {
                k: "workflow:",
                v: "PR #152 · Add billing worker IAM policy",
                cls: "trace-warn",
              },
              {
                k: "dispatch:",
                v: "blocked at Gate C · human review required",
                cls: "trace-blue",
              },
            ],
          },
          {
            stage: "validate",
            title: "X-Control Gates A / B / C in Code",
            badge: "WILDCARD BLOCKED",
            lines: [
              {
                k: "gate_a:",
                v: "Target module inside infra/iam allow-list",
                cls: "trace-blue",
              },
              {
                k: "gate_b:",
                v: "14 lines changed (cap: 40)",
                cls: "trace-blue",
              },
              {
                k: "gate_c:",
                v: "Wildcard IAM rejected and logged to audit trail",
                cls: "trace-warn",
              },
              { k: "review_bot:", v: "Agent Review holds zero write tokens" },
            ],
          },
          {
            stage: "propose",
            title: "Scoped Fix PR & Evidence Artifact",
            badge: "14-LINE SCOPED DIFF",
            lines: [
              { k: "branch:", v: "agent/fix-e81f4c9" },
              {
                k: "diff:",
                v: '- Action: "iam:*", Resource: "*" # BLOCKED by Gate C',
                cls: "trace-warn",
              },
              {
                k: "replace:",
                v: '+ Action: ["s3:GetObject", "s3:ListBucket"]',
                cls: "trace-green",
              },
              {
                k: "evidence:",
                v: "evidence.json + plan sha256 attached",
                cls: "trace-blue",
              },
            ],
          },
          {
            stage: "merge",
            title: "Human Approval & Kill Switch",
            badge: "AWAITING HUMAN MERGE",
            lines: [
              {
                k: "human_gate:",
                v: "Named engineer sign-off required before merge",
                cls: "trace-green",
              },
              {
                k: "kill_switch:",
                v: "AGENT_ENABLED=false reversible in one command",
                cls: "trace-warn",
              },
              {
                k: "rollback:",
                v: "Previous-good 40-char SHA armed for instant restore",
              },
              { k: "deep_link:", v: PULLS_URL, cls: "trace-blue" },
            ],
          },
        ],
        dispatch_status: "blocked at Gate C · human review required",
        github_run_url: PULLS_URL,
        github_workflow_url: WORKFLOW_URL,
        github_pr_url: PULLS_URL,
        created_at: now,
      },
      insight: {
        id: insightId,
        triage_id: triageId,
        severity: "high",
        category: "X-Control Policy Block",
        title: "Blocked wildcard IAM on PR #152 · Add billing worker IAM policy",
        recommendation:
          "Review least-privilege replacement diff and reject iam:* wildcard.",
        posture: "AI + engineer",
        github_url: PULLS_URL,
        created_at: now,
      },
    };
  } else if (scenario === "drift_check_run") {
    bundle = {
      run: {
        id: runId,
        event_type: "check_run",
        repo: DEMO_REPO,
        workflow_name: "Terraform Drift Check",
        branch: "main",
        commit_sha: "c39a77e1b410",
        actor: "gha-plan",
        conclusion: "failure",
        status: "completed",
        triage_id: triageId,
        verdict: "scoped_pr_ready",
        summary:
          "Drift detected on security_group egress rule; scoped 18-line reconciliation PR ready.",
        github_url: WORKFLOW_URL,
        pr_url: PULLS_URL,
        created_at: now,
      },
      triage: {
        id: triageId,
        run_id: runId,
        repo: DEMO_REPO,
        event_type: "check_run",
        workflow_name: "Terraform Drift Check",
        commit_sha: "c39a77e1b410",
        verdict: "scoped_pr_ready",
        posture: "AI + engineer",
        autonomy_level: "L3",
        root_cause:
          "Plan exited with code 2: drift detected on security_group egress rule.",
        proposed_fix_summary:
          "Generated a 18-line scoped Terraform reconciliation diff with OPA and CVE gates passed.",
        diff_lines_changed: 18,
        diff_preview: [
          "- cidr_blocks = [\"0.0.0.0/0\"]   # out-of-band console edit",
          "+ cidr_blocks = [var.vpc_cidr]",
          "+ description = \"Scoped internal egress restored by X-Ops\"",
        ],
        gates: [
          {
            gate: "Gate A",
            rule: "Scope allow-list",
            status: "pass",
            detail: "Target module inside infra/network allow-list",
          },
          {
            gate: "Gate B",
            rule: "40-line diff cap",
            status: "pass",
            detail: "18 lines changed (cap: 40)",
          },
          {
            gate: "Gate C",
            rule: "OPA + NO_WILDCARD_IAM",
            status: "pass",
            detail: "Read-only plan clean; zero wildcards",
          },
        ],
        steps: [
          {
            stage: "detect",
            title: "GitHub Webhook -> FastAPI Event Handler",
            badge: "CHECK_RUN · FAILURE",
            lines: [
              {
                k: "event:",
                v: "X-GitHub-Event: check_run (HMAC-SHA256 verified)",
              },
              { k: "repo:", v: `${DEMO_REPO} @ main (c39a77e1b410)` },
              {
                k: "finding:",
                v: "Terraform plan exit code 2 (security_group egress drift)",
                cls: "trace-warn",
              },
              {
                k: "dispatch:",
                v: "ready for agent-fix.yml",
                cls: "trace-blue",
              },
            ],
          },
          {
            stage: "validate",
            title: "X-Control Gates A / B / C in Code",
            badge: "GATES PASSED",
            lines: [
              {
                k: "gate_a:",
                v: "Scope allow-list passed (infra/network/sg.tf)",
                cls: "trace-blue",
              },
              {
                k: "gate_b:",
                v: "18 lines changed (within 40-line cap)",
                cls: "trace-blue",
              },
              {
                k: "gate_c:",
                v: "OPA policy and CVE scan passed",
                cls: "trace-green",
              },
              { k: "review_bot:", v: "Zero write tokens held" },
            ],
          },
          {
            stage: "propose",
            title: "Scoped Reconciliation PR",
            badge: "18-LINE SCOPED DIFF",
            lines: [
              { k: "branch:", v: "agent/fix-sg-egress-drift" },
              {
                k: "remove:",
                v: '- cidr_blocks = ["0.0.0.0/0"]',
                cls: "trace-warn",
              },
              {
                k: "restore:",
                v: "+ cidr_blocks = [var.vpc_cidr]",
                cls: "trace-green",
              },
              {
                k: "evidence:",
                v: "Redacted plan.txt + sha256 attached",
                cls: "trace-blue",
              },
            ],
          },
          {
            stage: "merge",
            title: "Human Approval & Kill Switch",
            badge: "AWAITING HUMAN MERGE",
            lines: [
              {
                k: "human_gate:",
                v: "Assigned to @platform-lead for approval",
                cls: "trace-green",
              },
              {
                k: "kill_switch:",
                v: "AGENT_ENABLED=false armed",
                cls: "trace-warn",
              },
              { k: "rollback:", v: "Known-good SHA armed" },
              { k: "deep_link:", v: WORKFLOW_URL, cls: "trace-blue" },
            ],
          },
        ],
        dispatch_status: "ready for agent-fix.yml",
        github_run_url: WORKFLOW_URL,
        github_workflow_url: WORKFLOW_URL,
        github_pr_url: PULLS_URL,
        created_at: now,
      },
      insight: {
        id: insightId,
        triage_id: triageId,
        severity: "medium",
        category: "Drift Reconciliation",
        title: "Security group egress drift triaged (c39a77e1)",
        recommendation:
          "Approve 18-line scoped Terraform PR restoring internal VPC egress CIDR.",
        posture: "AI + engineer",
        github_url: WORKFLOW_URL,
        created_at: now,
      },
    };
  } else {
    bundle = {
      run: {
        id: runId,
        event_type: "workflow_run",
        repo: DEMO_REPO,
        workflow_name: "Agent Fix · Smoke Verification",
        branch: "main",
        commit_sha: "a62b90f3d811",
        actor: "gha-apply",
        conclusion: "failure",
        status: "completed",
        triage_id: triageId,
        verdict: "scoped_pr_ready",
        summary:
          "Triaged HTTP 504 on /checkout/health and prepared 18-line scoped fix PR.",
        github_url: WORKFLOW_URL,
        pr_url: PULLS_URL,
        created_at: now,
      },
      triage: {
        id: triageId,
        run_id: runId,
        repo: DEMO_REPO,
        event_type: "workflow_run",
        workflow_name: "Agent Fix · Smoke Verification",
        commit_sha: "a62b90f3d811",
        verdict: "scoped_pr_ready",
        posture: "AI + engineer",
        autonomy_level: "L3",
        root_cause:
          "Smoke probe returned HTTP 504 on /checkout/health after deployment a62b90f3.",
        proposed_fix_summary:
          "Synthesized an 18-line scoped remediation diff increasing readiness probe timeout and pinning retry backoff.",
        diff_lines_changed: 18,
        diff_preview: [
          "- readiness_timeout_sec = 5   # HTTP 504 on /checkout/health",
          "+ readiness_timeout_sec = 15",
          "+ warmup_retries = 2",
        ],
        gates: [
          {
            gate: "Gate A",
            rule: "Scope allow-list",
            status: "pass",
            detail: "Target module inside infra/checkout allow-list",
          },
          {
            gate: "Gate B",
            rule: "40-line diff cap",
            status: "pass",
            detail: "18 lines changed (cap: 40)",
          },
          {
            gate: "Gate C",
            rule: "OPA + NO_WILDCARD_IAM",
            status: "pass",
            detail: "Zero wildcards; evidence.json hashed",
          },
        ],
        steps: [
          {
            stage: "detect",
            title: "GitHub Webhook -> FastAPI Event Handler",
            badge: "WORKFLOW_RUN · FAILURE",
            lines: [
              {
                k: "event:",
                v: "X-GitHub-Event: workflow_run (HMAC-SHA256 verified)",
              },
              { k: "repo:", v: `${DEMO_REPO} @ main (a62b90f3d811)` },
              {
                k: "workflow:",
                v: "Agent Fix · Smoke Verification (HTTP 504)",
                cls: "trace-warn",
              },
              {
                k: "dispatch:",
                v: "ready for agent-fix.yml",
                cls: "trace-blue",
              },
            ],
          },
          {
            stage: "validate",
            title: "X-Control Gates A / B / C in Code",
            badge: "GATES PASSED",
            lines: [
              {
                k: "gate_a:",
                v: "Scope allow-list passed (infra/checkout/service.tf)",
                cls: "trace-blue",
              },
              {
                k: "gate_b:",
                v: "18 lines changed (cap: 40)",
                cls: "trace-blue",
              },
              {
                k: "gate_c:",
                v: "OPA, CVE, and prompt-injection scan passed",
                cls: "trace-green",
              },
              { k: "review_bot:", v: "Agent Review holds zero write tokens" },
            ],
          },
          {
            stage: "propose",
            title: "Scoped Fix PR & Evidence Artifact",
            badge: "18-LINE SCOPED DIFF",
            lines: [
              { k: "branch:", v: "agent/fix-a62b90f" },
              {
                k: "diff_remove:",
                v: "- readiness_timeout_sec = 5",
                cls: "trace-warn",
              },
              {
                k: "diff_add:",
                v: "+ readiness_timeout_sec = 15 + warmup_retries = 2",
                cls: "trace-green",
              },
              {
                k: "evidence:",
                v: "redacted plan.txt + sha256 + evidence.json",
                cls: "trace-blue",
              },
            ],
          },
          {
            stage: "merge",
            title: "Human Approval & Kill Switch",
            badge: "AWAITING HUMAN MERGE",
            lines: [
              {
                k: "human_gate:",
                v: "Assigned to @platform-lead for approval",
                cls: "trace-green",
              },
              {
                k: "kill_switch:",
                v: "AGENT_ENABLED=false reversible in one command",
                cls: "trace-warn",
              },
              { k: "rollback:", v: "Previous-good 40-char SHA armed" },
              { k: "deep_link:", v: WORKFLOW_URL, cls: "trace-blue" },
            ],
          },
        ],
        dispatch_status: "ready for agent-fix.yml",
        github_run_url: WORKFLOW_URL,
        github_workflow_url: WORKFLOW_URL,
        github_pr_url: PULLS_URL,
        created_at: now,
      },
      insight: {
        id: insightId,
        triage_id: triageId,
        severity: "medium",
        category: "Agentic Triage & Fix",
        title: "Smoke 504 on /checkout/health isolated (a62b90f3)",
        recommendation:
          "Review 18-line scoped PR updating readiness_timeout_sec and warmup retries.",
        posture: "AI + engineer",
        github_url: WORKFLOW_URL,
        created_at: now,
      },
    };
  }

  bundles = [bundle, ...bundles];

  return {
    status: "simulated",
    hmac_verified: true,
    event_type: bundle.run.event_type,
    run: bundle.run,
    triage_id: bundle.triage.id,
  };
}
