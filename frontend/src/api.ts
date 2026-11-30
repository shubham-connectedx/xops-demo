import {
  fallbackHealth,
  fallbackInsights,
  fallbackRuns,
  fallbackSimulate,
  fallbackTriage,
} from "./data/demoApiFallback";

export type EventType = "workflow_run" | "pull_request" | "check_run";
export type GateStatus = "pass" | "blocked" | "warn";
export type Verdict =
  | "scoped_pr_ready"
  | "wildcard_blocked"
  | "merged_verified"
  | "monitoring";

export interface HealthResponse {
  status: string;
  version: string;
  repo: string;
  supported_events: EventType[];
  hmac_enabled: boolean;
}

export interface RunRecord {
  id: string;
  event_type: EventType;
  repo: string;
  workflow_name: string;
  branch: string;
  commit_sha: string;
  actor: string;
  conclusion: string;
  status: string;
  triage_id: string;
  verdict: Verdict;
  summary: string;
  github_url: string;
  pr_url: string | null;
  created_at: string;
}

export interface GateCheck {
  gate: string;
  rule: string;
  status: GateStatus;
  detail: string;
}

export interface TriageStep {
  stage: "detect" | "validate" | "propose" | "merge";
  title: string;
  badge: string;
  lines: Array<{ k: string; v: string; cls?: string }>;
}

export interface TriageDetail {
  id: string;
  run_id: string;
  repo: string;
  event_type: EventType;
  workflow_name: string;
  commit_sha: string;
  verdict: string;
  posture: "AI agents" | "AI + engineer" | "Engineer-led";
  autonomy_level: "L1" | "L2" | "L3" | "L4";
  root_cause: string;
  proposed_fix_summary: string;
  diff_lines_changed: number;
  diff_preview: string[];
  gates: GateCheck[];
  steps: TriageStep[];
  dispatch_status: string;
  github_run_url: string;
  github_workflow_url: string;
  github_pr_url: string | null;
  created_at: string;
}

export interface InsightItem {
  id: string;
  triage_id: string;
  severity: "high" | "medium" | "info";
  category: string;
  title: string;
  recommendation: string;
  posture: string;
  github_url: string;
  created_at: string;
}

export interface InsightsResponse {
  summary: {
    total_events: number;
    scoped_prs_opened: number;
    wildcards_blocked: number;
    verified_merges: number;
    avg_triage_minutes: number;
    cache_hit_rate_pct: number;
    [key: string]: number | string;
  };
  insights: InsightItem[];
}

export type SimulationScenario =
  | "smoke_failure"
  | "wildcard_iam_pr"
  | "drift_check_run";

export interface SimulateResponse {
  status: string;
  hmac_verified: boolean;
  event_type: EventType;
  run: RunRecord;
  triage_id: string;
}

const API_BASE = ((import.meta.env.VITE_API_BASE as string | undefined) || "").replace(
  /\/$/,
  ""
);

async function requestJsonOrFallback<T>(
  path: string,
  fallback: () => T,
  init?: RequestInit
): Promise<T> {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
      ...init,
    });
    const contentType = res.headers.get("content-type") || "";
    if (!res.ok || !contentType.includes("application/json")) {
      return fallback();
    }
    return (await res.json()) as T;
  } catch {
    return fallback();
  }
}

export function fetchHealth(): Promise<HealthResponse> {
  return requestJsonOrFallback<HealthResponse>("/api/health", fallbackHealth);
}

export function fetchRuns(
  eventType?: EventType | "all",
  limit = 20
): Promise<RunRecord[]> {
  const params = new URLSearchParams({ limit: String(limit) });
  if (eventType && eventType !== "all") {
    params.set("event_type", eventType);
  }
  return requestJsonOrFallback<RunRecord[]>(
    `/api/runs?${params.toString()}`,
    () => fallbackRuns(eventType, limit)
  );
}

export function fetchInsights(limit = 12): Promise<InsightsResponse> {
  return requestJsonOrFallback<InsightsResponse>(
    `/api/insights?limit=${limit}`,
    () => fallbackInsights(limit)
  );
}

export function fetchTriage(triageId: string): Promise<TriageDetail> {
  return requestJsonOrFallback<TriageDetail>(
    `/api/triage/${encodeURIComponent(triageId)}`,
    () => fallbackTriage(triageId)
  );
}

export function simulateWebhook(
  scenario: SimulationScenario
): Promise<SimulateResponse> {
  return requestJsonOrFallback<SimulateResponse>(
    "/api/simulate",
    () => fallbackSimulate(scenario),
    {
      method: "POST",
      body: JSON.stringify({ scenario }),
    }
  );
}
