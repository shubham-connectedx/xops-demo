import React, { useEffect, useState } from "react";
import {
  fetchInsights,
  fetchRuns,
  fetchTriage,
  simulateWebhook,
  type EventType,
  type InsightItem,
  type InsightsResponse,
  type RunRecord,
  type SimulationScenario,
  type TriageDetail,
} from "../api";
import {
  ActivityIcon,
  AlertOctagonIcon,
  ArrowLeftIcon,
  ArrowUpRightIcon,
  CheckIcon,
  CodeIcon,
  CopyIcon,
  GitMergeIcon,
  GitPrIcon,
  RefreshIcon,
  ShieldCheckIcon,
  WebhookIcon,
} from "./Icons";

interface LiveInsightsSectionProps {
  apiHealthy: boolean;
  repoName?: string;
  onBack: () => void;
}

const VERDICT_META: Record<
  RunRecord["verdict"],
  { label: string; cls: "is-blue" | "is-orange" | "is-green" }
> = {
  scoped_pr_ready: { label: "Scoped PR Ready", cls: "is-blue" },
  wildcard_blocked: { label: "Wildcard Blocked", cls: "is-orange" },
  merged_verified: { label: "Verified", cls: "is-green" },
  monitoring: { label: "Monitoring", cls: "is-blue" },
};

const STAGE_META = [
  { key: "detect", num: "01", label: "Detect", cls: "is-orange" },
  { key: "validate", num: "02", label: "Validate", cls: "" },
  { key: "propose", num: "03", label: "Propose", cls: "" },
  { key: "merge", num: "04", label: "Merge", cls: "is-green" },
] as const;

export const LiveInsightsSection: React.FC<LiveInsightsSectionProps> = ({
  apiHealthy,
  repoName,
  onBack,
}) => {
  const [eventFilter, setEventFilter] = useState<EventType | "all">("all");
  const [runs, setRuns] = useState<RunRecord[]>([]);
  const [insightsData, setInsightsData] = useState<InsightsResponse | null>(null);
  const [selectedTriageId, setSelectedTriageId] = useState<string | null>(null);
  const [triage, setTriage] = useState<TriageDetail | null>(null);
  const [activeStageIdx, setActiveStageIdx] = useState(0);
  const [showRawJson, setShowRawJson] = useState(false);
  const [loadingFeed, setLoadingFeed] = useState(true);
  const [loadingTriage, setLoadingTriage] = useState(false);
  const [simulating, setSimulating] = useState<SimulationScenario | null>(null);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadFeed = async (
    filter: EventType | "all",
    focusTriageId?: string
  ) => {
    setLoadingFeed(true);
    setErrorMsg(null);
    try {
      const [runsRes, insightsRes] = await Promise.all([
        fetchRuns(filter, 20),
        fetchInsights(10),
      ]);
      setRuns(runsRes);
      setInsightsData(insightsRes);

      const nextId =
        focusTriageId ||
        (selectedTriageId && runsRes.some((r) => r.triage_id === selectedTriageId)
          ? selectedTriageId
          : runsRes[0]?.triage_id || null);

      setSelectedTriageId(nextId);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Unable to load live FastAPI event feed."
      );
    } finally {
      setLoadingFeed(false);
    }
  };

  useEffect(() => {
    void loadFeed(eventFilter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventFilter]);

  useEffect(() => {
    if (!selectedTriageId) {
      setTriage(null);
      return;
    }
    let cancelled = false;
    setLoadingTriage(true);
    fetchTriage(selectedTriageId)
      .then((detail) => {
        if (!cancelled) {
          setTriage(detail);
          setActiveStageIdx(0);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMsg(
            err instanceof Error ? err.message : "Failed to load triage detail."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingTriage(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedTriageId]);

  const handleSimulate = async (scenario: SimulationScenario) => {
    setSimulating(scenario);
    setErrorMsg(null);
    try {
      const res = await simulateWebhook(scenario);
      if (eventFilter !== "all" && eventFilter !== res.event_type) {
        setEventFilter("all");
      }
      await loadFeed("all", res.triage_id);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Failed to trigger simulated GitHub webhook."
      );
    } finally {
      setSimulating(null);
    }
  };

  const activeStep = triage?.steps[activeStageIdx] || triage?.steps[0] || null;

  const handleCopyTrace = async () => {
    if (!triage || !activeStep) return;
    const text = [
      `${triage.id} · ${activeStep.title} (${activeStep.badge})`,
      ...activeStep.lines.map((l) => `${l.k} ${l.v}`),
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const renderStageIcon = (stage: string) => {
    if (stage === "detect") return <ActivityIcon size={14} />;
    if (stage === "validate") return <ShieldCheckIcon size={14} />;
    if (stage === "propose") return <GitPrIcon size={14} />;
    return <GitMergeIcon size={14} />;
  };

  const summary = insightsData?.summary;

  return (
    <section id="live-feed">
      {/* Dark Charcoal Header Band matching connectedxinc.com Hero & Approach */}
      <div className="devops-hero">
        <div className="container">
          <div className="devops-hero-top">
            <div>
              <button className="back-link-btn" type="button" onClick={onBack}>
                <ArrowLeftIcon size={14} />
                Back to X-Ops Platform
              </button>
              <h1 className="devops-title">
                X-Ops <em>DevOps</em> · Live Event Insights
              </h1>
              <p className="devops-sub">
                Live insights served from FastAPI (<code>/api/runs</code>,{" "}
                <code>/api/insights</code>, <code>/api/triage/{"{id}"}</code>) for{" "}
                <strong>{repoName || "ConnectedX-AgenticAI/ai-in-devops-demo"}</strong>{" "}
                with HMAC-SHA256 webhook verification and deep links back to GitHub.
              </p>
            </div>

            <div className="webhook-actions" aria-label="Trigger signed test webhooks">
              <span className="webhook-label">
                <WebhookIcon size={14} />
                Simulate webhook:
              </span>
              <button
                className="btn-secondary"
                type="button"
                disabled={simulating !== null}
                onClick={() => void handleSimulate("smoke_failure")}
              >
                {simulating === "smoke_failure" ? "Sending..." : "Smoke Failure"}
              </button>
              <button
                className="btn-secondary"
                type="button"
                disabled={simulating !== null}
                onClick={() => void handleSimulate("wildcard_iam_pr")}
              >
                {simulating === "wildcard_iam_pr" ? "Sending..." : "Wildcard IAM PR"}
              </button>
              <button
                className="btn-secondary"
                type="button"
                disabled={simulating !== null}
                onClick={() => void handleSimulate("drift_check_run")}
              >
                {simulating === "drift_check_run" ? "Sending..." : "Drift Check"}
              </button>
              <button
                className="icon-btn"
                type="button"
                aria-label="Refresh live feed"
                title="Refresh live feed"
                onClick={() => void loadFeed(eventFilter)}
              >
                <RefreshIcon size={14} />
              </button>
            </div>
          </div>

          <div
            className="outcomes-ledger outcomes-hero"
            aria-label="Live API metrics"
          >
            <div className="outcome-cell is-blue">
              <span className="outcome-val">{summary?.total_events ?? runs.length}</span>
              <span className="outcome-label">Signed webhook events processed</span>
            </div>
            <div className="outcome-cell is-green">
              <span className="outcome-val">
                {(summary?.scoped_prs_opened ?? 0) + (summary?.verified_merges ?? 0)}
              </span>
              <span className="outcome-label">Scoped PRs &amp; verified checks</span>
            </div>
            <div className="outcome-cell is-orange">
              <span className="outcome-val">{summary?.wildcards_blocked ?? 0}</span>
              <span className="outcome-label">Wildcard policies blocked in Gate C</span>
            </div>
            <div className="outcome-cell is-blue">
              <span className="outcome-val">
                {summary?.cache_hit_rate_pct ?? 80.1}%
              </span>
              <span className="outcome-label">Prompt cache hit rate · 9 min triage</span>
            </div>
          </div>
        </div>
      </div>

      {/* Cool Light-Gray Canvas (#f2f3f6) holding crisp White workspace frames */}
      <div className="section-band band-gray">
        <div className="container">
          {errorMsg && (
            <div className="api-error-banner" role="alert">
              {errorMsg} {!apiHealthy && "Ensure the FastAPI service is running on port 8000."}
            </div>
          )}

          <div className="feed-shell">
            <aside className="feed-rail" aria-label="GitHub webhook runs">
              <div className="feed-rail-head">
                <div className="feed-rail-top">
                  <span className="feed-rail-title">Webhook Runs</span>
                  <span className="feed-endpoint-tag">GET /api/runs</span>
                </div>
                <div
                  className="feed-filter-row"
                  role="group"
                  aria-label="Filter by GitHub event type"
                >
                  {(["all", "workflow_run", "pull_request", "check_run"] as const).map(
                    (evt) => (
                      <button
                        key={evt}
                        type="button"
                        className={`feed-filter-btn ${eventFilter === evt ? "active" : ""}`}
                        aria-pressed={eventFilter === evt}
                        onClick={() => setEventFilter(evt)}
                      >
                        {evt === "all" ? "All" : evt}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="runs-list">
                {loadingFeed && runs.length === 0 ? (
                  <div className="feed-empty-msg">
                    Loading webhook runs from FastAPI...
                  </div>
                ) : runs.length === 0 ? (
                  <div className="feed-empty-msg">
                    No events match this filter yet. Trigger a test webhook above.
                  </div>
                ) : (
                  runs.map((run) => {
                    const vMeta = VERDICT_META[run.verdict];
                    const isSelected = run.triage_id === selectedTriageId;
                    return (
                      <div
                        key={run.id}
                        role="button"
                        tabIndex={0}
                        className={`run-row ${isSelected ? "active" : ""}`}
                        aria-current={isSelected ? "true" : undefined}
                        onClick={() => setSelectedTriageId(run.triage_id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedTriageId(run.triage_id);
                          }
                        }}
                      >
                        <div className="run-row-top">
                          <span className="event-tag">{run.event_type}</span>
                          <span className={`verdict-tag ${vMeta.cls}`}>
                            {vMeta.label}
                          </span>
                        </div>
                        <div className="run-name">{run.workflow_name}</div>
                        <div className="run-summary">{run.summary}</div>
                        <div className="run-meta">
                          <span>
                            {run.branch} · {run.commit_sha.slice(0, 8)}
                          </span>
                          <a
                            className="run-gh-link"
                            href={run.pr_url || run.github_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                          >
                            GitHub
                            <ArrowUpRightIcon size={11} />
                          </a>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </aside>

            <div className="triage-pane" aria-live="polite">
              {loadingTriage || !triage ? (
                <div className="feed-empty-msg">
                  {loadingTriage
                    ? "Fetching triage trace from GET /api/triage/{id}..."
                    : "Select any webhook run on the left to inspect its agentic triage and X-Control gates."}
                </div>
              ) : (
                <>
                  <div className="triage-head">
                    <div>
                      <div className="triage-title">{triage.workflow_name}</div>
                      <div className="triage-meta">
                        <span>API: /api/triage/{triage.id}</span>
                        <span>
                          {triage.posture} · {triage.autonomy_level}
                        </span>
                        <span>SHA: {triage.commit_sha.slice(0, 10)}</span>
                      </div>
                    </div>
                    <div className="triage-links">
                      <button
                        className="btn-secondary"
                        type="button"
                        aria-pressed={showRawJson}
                        onClick={() => setShowRawJson((prev) => !prev)}
                      >
                        <CodeIcon size={13} />
                        {showRawJson ? "Hide JSON" : "API JSON"}
                      </button>
                      <a
                        className="btn-secondary"
                        href={triage.github_run_url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        GitHub Run
                        <ArrowUpRightIcon size={12} />
                      </a>
                      {triage.github_pr_url && (
                        <a
                          className="btn-primary"
                          href={triage.github_pr_url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Review PR
                          <ArrowUpRightIcon size={12} />
                        </a>
                      )}
                    </div>
                  </div>

                  {showRawJson && (
                    <pre className="json-preview-box">
                      {JSON.stringify(triage, null, 2)}
                    </pre>
                  )}

                  <div className="triage-summary-bar">
                    <div className="triage-summary-cell">
                      <div className="triage-summary-label">Root Cause Evidence</div>
                      <div className="triage-summary-text">{triage.root_cause}</div>
                    </div>
                    <div className="triage-summary-cell">
                      <div className="triage-summary-label">
                        Proposed Remediation ({triage.dispatch_status})
                      </div>
                      <div className="triage-summary-text">
                        {triage.proposed_fix_summary}
                      </div>
                    </div>
                  </div>

                  <div className="loop-steps">
                    {triage.steps.map((step, idx) => {
                      const meta = STAGE_META[idx] || STAGE_META[0];
                      return (
                        <button
                          key={step.stage}
                          type="button"
                          className={`loop-step ${meta.cls} ${
                            activeStageIdx === idx ? "active" : ""
                          }`}
                          onClick={() => setActiveStageIdx(idx)}
                        >
                          <span className="loop-step-stage">
                            {renderStageIcon(step.stage)}
                            {meta.num} · {meta.label}
                          </span>
                          <strong>{step.badge}</strong>
                        </button>
                      );
                    })}
                  </div>

                  {activeStep && (
                    <div className="loop-console">
                      <div className="console-bar">
                        <span>{activeStep.title.toUpperCase()}</span>
                        <div className="console-bar-right">
                          <span
                            className={`console-status ${
                              activeStep.stage === "detect"
                                ? "is-orange"
                                : activeStep.stage === "merge"
                                ? "is-green"
                                : ""
                            }`}
                          >
                            {activeStep.badge}
                          </span>
                          <a
                            className="console-copy-btn"
                            href={triage.github_workflow_url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            agent-fix.yml
                            <ArrowUpRightIcon size={11} />
                          </a>
                          <button
                            className="console-copy-btn"
                            type="button"
                            onClick={() => void handleCopyTrace()}
                          >
                            <CopyIcon size={13} />
                            <span>{copied ? "Copied" : "Copy trace"}</span>
                          </button>
                        </div>
                      </div>

                      <div className="console-code">
                        {activeStep.lines.map((line, i) => (
                          <div className="trace-line" key={`${line.k}-${i}`}>
                            <span className="trace-k">{line.k}</span>
                            <span className={line.cls || "trace-v"}>{line.v}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="gates-strip" aria-label="X-Control policy gates">
                    {triage.gates.map((g) => (
                      <div className="gate-cell" key={g.gate}>
                        <div className="gate-top">
                          <span className="gate-name">
                            {g.gate} · {g.rule}
                          </span>
                          <span className={`gate-badge is-${g.status}`}>
                            {g.status === "pass" ? (
                              <CheckIcon size={13} />
                            ) : (
                              <AlertOctagonIcon size={13} />
                            )}
                            {g.status.toUpperCase()}
                          </span>
                        </div>
                        <div className="gate-detail">{g.detail}</div>
                      </div>
                    ))}
                  </div>

                  {triage.diff_preview.length > 0 && (
                    <div className="diff-strip">
                      <div className="diff-head">
                        <span>Scoped Patch Preview</span>
                        <span>{triage.diff_lines_changed} lines changed (cap: 40)</span>
                      </div>
                      <div className="diff-code">
                        {triage.diff_preview.map((line, idx) => (
                          <div
                            key={idx}
                            className={
                              line.startsWith("+")
                                ? "diff-line-add"
                                : line.startsWith("-")
                                ? "diff-line-del"
                                : ""
                            }
                          >
                            {line}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {insightsData && insightsData.insights.length > 0 && (
            <div className="insights-strip" aria-label="Prioritized X-Ops insights">
              <div className="insights-head">
                <span className="insights-title">Actionable X-Ops Insights</span>
                <span className="feed-endpoint-tag">GET /api/insights</span>
              </div>
              <div className="insight-rows">
                {insightsData.insights.map((ins: InsightItem) => (
                  <div className="insight-row" key={ins.id}>
                    <span className={`insight-sev is-${ins.severity}`}>
                      {ins.severity.toUpperCase()}
                    </span>
                    <div>
                      <div className="insight-main-title">
                        {ins.title} · {ins.category}
                      </div>
                      <div className="insight-main-rec">{ins.recommendation}</div>
                    </div>
                    <div className="insight-actions">
                      <button
                        className="text-btn"
                        type="button"
                        onClick={() => setSelectedTriageId(ins.triage_id)}
                      >
                        Inspect
                      </button>
                      <a
                        className="text-btn"
                        href={ins.github_url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        GitHub
                        <ArrowUpRightIcon size={11} />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
