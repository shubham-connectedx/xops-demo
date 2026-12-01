export type PhaseKey = "assess" | "automate" | "autonomize";
export type PostureKey = "overview" | "agents" | "hybrid" | "later" | "led";

export interface ModulePosture {
  key: Exclude<PostureKey, "overview">;
  label: string;
  text: string;
}

export interface PlatformModule {
  id: string;
  family: PhaseKey;
  familyLabel: string;
  name: string;
  sub: string;
  live?: boolean;
  liveLabel?: string;
  carriedBy: string;
  desc: string;
  postures: ModulePosture[];
}

export interface PhaseMeta {
  key: PhaseKey;
  label: string;
  title: string;
  desc: string;
  summary: string;
  footerLabel: string;
}

export interface LadderLevel {
  code: "L1" | "L2" | "L3" | "L4";
  shortTitle: string;
  shortDesc: string;
  label: string;
  pct: string;
  gatePrefix: string;
  gateDetail: string;
}

export interface DeliverableItem {
  id: string;
  title: string;
  desc: string;
  output: string;
}

export const STORAGE_KEY = "xops_portal_v5_urls";
export const THEME_KEY = "xops_v5_theme";

export const DEFAULT_TOOL_URLS: Record<string, string> = {
  "x-discover": "",
  "x-assess": "",
  "x-modernize": "",
  "x-engineer": "",
  "x-devops":
    "https://github.com/ConnectedX-AgenticAI/ai-in-devops-demo/actions/workflows/agent-fix.yml",
  "x-aiops": "",
  "x-finops": "https://d2bqlp6vopngr1.cloudfront.net/",
  "x-mlops": "",
};

export const POSTURE_OPTIONS: Array<{ key: PostureKey; label: string }> = [
  { key: "overview", label: "Overview" },
  { key: "agents", label: "AI agents" },
  { key: "hybrid", label: "AI + engineer" },
  { key: "later", label: "AI agents, later" },
  { key: "led", label: "Engineer-led" },
];

export const PHASES: PhaseMeta[] = [
  {
    key: "assess",
    label: "Assess",
    title: "X-Ops Assess",
    desc: "AI agents map the live estate and score every application to 6R/7R dispositions before anything moves.",
    summary: "Carried by AI-native discovery feeds + your CMDB",
    footerLabel: "Discover · Assess",
  },
  {
    key: "automate",
    label: "Automate",
    title: "X-Ops Automate",
    desc: "Run migration as an AI factory, provision conforming environments from code, and ship through human-gated PRs.",
    summary: "Carried by AI-augmented IaC + policy-as-code",
    footerLabel: "Modernize · Provisioner · DevOps",
  },
  {
    key: "autonomize",
    label: "Autonomize",
    title: "X-Ops Autonomize",
    desc: "Turn alert noise into evidence-backed diagnosis, price every run per unit of output, and gate ML/GenAI in run.",
    summary: "Carried by model registry, telemetry & billing feeds",
    footerLabel: "AIOps · FinOps · MLOps",
  },
];

export const MODULES: PlatformModule[] = [
  {
    id: "x-discover",
    family: "assess",
    familyLabel: "Assess",
    name: "Discover",
    sub: "Estate & Dependencies",
    carriedBy: "Discovery feeds + CMDB",
    desc: "AI agents map applications, repos, jobs, APIs, and live dependencies by default.",
    postures: [
      {
        key: "agents",
        label: "AI agents",
        text: "Scanners sweep apps, servers, repos, jobs, and APIs so dependency maps assemble without interviews.",
      },
      {
        key: "hybrid",
        label: "AI + engineer",
        text: "Map walk-through with your team turns tribal knowledge into a shared diagram.",
      },
      {
        key: "later",
        label: "AI agents, later",
        text: "Agents re-scan automatically on drift so the estate map never ages.",
      },
    ],
  },
  {
    id: "x-assess",
    family: "assess",
    familyLabel: "Assess",
    name: "Assess",
    sub: "7R & Cloud Readiness",
    carriedBy: "Discovery data + scoring engine",
    desc: "Repeatable AI scoring engine across technical debt, 6R/7R dispositions, risk, and effort.",
    postures: [
      {
        key: "agents",
        label: "AI agents",
        text: "Scores every application identically across tech debt, 6R/7R disposition, cloud readiness, risk, and effort.",
      },
      {
        key: "led",
        label: "Engineer-led",
        text: "Engineers sit with your team to walk the scores so classification becomes an accountable decision.",
      },
      {
        key: "later",
        label: "AI agents, later",
        text: "Scoring re-runs automatically in pipeline on every release.",
      },
    ],
  },
  {
    id: "x-modernize",
    family: "automate",
    familyLabel: "Automate",
    name: "Modernize",
    sub: "Migration Factory",
    carriedBy: "Conversion + migration factory",
    desc: "Migration as an AI-run factory with conversion, automated parity proof, and rehearsed rollback.",
    postures: [
      {
        key: "agents",
        label: "AI agents",
        text: "Factory line runs convert, test, and reconcile by rule; cutover and rollback playbooks execute as written.",
      },
      {
        key: "hybrid",
        label: "AI + engineer",
        text: "Conversion assistance drafts the change while an engineer reviews and merges at the PR gate.",
      },
      {
        key: "led",
        label: "Engineer-led",
        text: "Generated test-suite review and data reconciliation sign-off per wave.",
      },
    ],
  },
  {
    id: "x-engineer",
    family: "automate",
    familyLabel: "Automate",
    name: "Intelligent Provisioner",
    sub: "AI-Augmented IaC",
    carriedBy: "Declarative IaC + policy-as-code",
    desc: "Conforming, ephemeral environments produced from Terraform, OpenTofu, or Bicep code every time.",
    postures: [
      {
        key: "agents",
        label: "AI agents",
        text: "Declarative blueprints apply via pipeline, policy-as-code checks run, and drift detection watches continuously.",
      },
      {
        key: "hybrid",
        label: "AI + engineer",
        text: "Agent proposes a scoped IaC or IAM patch and an engineer merges; wildcards are rejected in code.",
      },
      {
        key: "led",
        label: "Engineer-led",
        text: "Reusable landing-zone module design and guardrail decisions.",
      },
    ],
  },
  {
    id: "x-devops",
    family: "automate",
    familyLabel: "Automate",
    name: "DevOps",
    sub: "Agentic CI/CD & Gates",
    live: true,
    liveLabel: "Live API Feed",
    carriedBy: "GitHub webhooks -> FastAPI -> X-Ops API",
    desc: "Self-healing agentic deployment pipeline with standardized CI/CD, AI checks on every commit, event-driven insights, and human approval at merge.",
    postures: [
      {
        key: "agents",
        label: "AI agents",
        text: "Pipeline templates, CVE vulnerability gates, and release evidence capture run per commit without exceptions.",
      },
      {
        key: "hybrid",
        label: "AI + engineer",
        text: "PR review drafts comments, test gen proposes suites, and triage explains red builds before human merge.",
      },
      {
        key: "led",
        label: "Engineer-led",
        text: "DORA four baseline review published with each service team.",
      },
    ],
  },
  {
    id: "x-aiops",
    family: "autonomize",
    familyLabel: "Autonomize",
    name: "AIOps",
    sub: "Signal Triage & RCA",
    carriedBy: "Telemetry correlation",
    desc: "Alert noise becomes signal before a human sees it, delivering AI diagnosis with cited evidence.",
    postures: [
      {
        key: "agents",
        label: "AI agents",
        text: "Real-time event storm correlation and deduplicated incident summarization.",
      },
      {
        key: "hybrid",
        label: "AI + engineer",
        text: "Triage and RCA draft arrive at on-call with evidence; controlled remediation executes on approval.",
      },
      {
        key: "led",
        label: "Engineer-led",
        text: "SLO and error-budget decisions plus blameless postmortem facilitation.",
      },
    ],
  },
  {
    id: "x-finops",
    family: "autonomize",
    familyLabel: "Autonomize",
    name: "FinOps",
    sub: "Cloud & Token Economics",
    live: true,
    liveLabel: "Live Dashboard",
    carriedBy: "Billing + usage telemetry",
    desc: "Token Economics Dashboard reading cost per unit of output so every workload change and AI agent run carries its price.",
    postures: [
      {
        key: "agents",
        label: "AI agents",
        text: "Cost allocation, waste identification, anomaly detection, and chargeback/showback every cycle.",
      },
      {
        key: "hybrid",
        label: "AI + engineer",
        text: "Workload rightsizing and cache optimization proposals land at the service owner for approval.",
      },
      {
        key: "led",
        label: "Engineer-led",
        text: "Token economics and unit-cost forecast reviews with finance and engineering.",
      },
    ],
  },
  {
    id: "x-mlops",
    family: "autonomize",
    familyLabel: "Autonomize",
    name: "MLOps",
    sub: "Gated Models & Drift",
    carriedBy: "Model registry + drift monitor",
    desc: "AI models travel the same gated road as software, with drift and LLM task cost managed in run.",
    postures: [
      {
        key: "agents",
        label: "AI agents",
        text: "Deployment templates, experiment tracking, model/prompt versioning, and continuous drift monitoring.",
      },
      {
        key: "hybrid",
        label: "AI + engineer",
        text: "Drift-triggered retraining proposes the run; a human gates promotion via canary with rollback.",
      },
      {
        key: "led",
        label: "Engineer-led",
        text: "Evaluation baseline curation and LLM cost-target setting.",
      },
    ],
  },
];

export const LADDER_LEVELS: LadderLevel[] = [
  {
    code: "L1",
    shortTitle: "L1 · Assist",
    shortDesc: "Estate maps, 7R scores & RCA drafts",
    label: "L1 · Assist (Drafts Only)",
    pct: "25%",
    gatePrefix: "L1 Gate:",
    gateDetail:
      "Zero production mutation. AI agents sweep repos, CMDBs, billing feeds, and telemetry read-only to produce maps and scores.",
  },
  {
    code: "L2",
    shortTitle: "L2 · Act on Approval",
    shortDesc: "Executes only on named sign-off",
    label: "L2 · Act on Approval",
    pct: "50%",
    gatePrefix: "L2 Gate:",
    gateDetail:
      "Generates ranked 7R wave plans, evidence-linked RCA drafts, and rightsizing proposals that execute on named human approval.",
  },
  {
    code: "L3",
    shortTitle: "L3 · Act Inside Scope",
    shortDesc: "40-line cap & validator-checked PRs",
    label: "L3 · Act Inside Scope",
    pct: "75%",
    gatePrefix: "L3 Gate:",
    gateDetail:
      "Opens validator-checked PRs inside a 40-line scope cap via short-lived OIDC tokens; wildcards are blocked and audited.",
  },
  {
    code: "L4",
    shortTitle: "L4 · Own Repeatable",
    shortDesc: "Drift re-scans & scheduled FinOps",
    label: "L4 · Own Repeatable",
    pct: "100%",
    gatePrefix: "L4 Gate:",
    gateDetail:
      "Runs continuous drift re-scans, parity checks, and scheduled chargeback under strict token caps and one-command kill switch.",
  },
];

export const DELIVERABLES: DeliverableItem[] = [
  {
    id: "model",
    title: "Model Selection",
    desc: "Benchmark accuracy, latency, prompt cache hit rates, and hosting boundaries across workload tiers.",
    output: "Selection matrix + evaluation report",
  },
  {
    id: "autonomy",
    title: "Agent & Autonomy",
    desc: "Assign AI agents, AI + engineer, or engineer-led postures and L1 to L4 gates by blast radius and reversibility.",
    output: "Decision record + autonomy ladder",
  },
  {
    id: "context",
    title: "Context Architecture",
    desc: "Wire native discovery feeds, CMDBs, CI/CD webhooks, telemetry, and billing exports into auditable paths.",
    output: "Architecture + integration map",
  },
  {
    id: "unit-econ",
    title: "Unit-Economics Method",
    desc: "Meter every agent run and workload change per unit of output, delivered as a repeatable capability.",
    output: "Unit-economics model (capability)",
  },
];
