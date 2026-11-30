import React, { useEffect, useRef, useState } from "react";
import {
  LADDER_LEVELS,
  MODULES,
  PHASES,
  POSTURE_OPTIONS,
  type PhaseKey,
  type PlatformModule,
  type PostureKey,
} from "../data/platform";
import {
  ArrowUpRightIcon,
  ChevronDownIcon,
  CloseIcon,
  ModuleIcon,
  PhaseIcon,
  SearchIcon,
  ShieldCheckIcon,
} from "./Icons";

interface PlatformSectionProps {
  toolUrls: Record<string, string>;
  onLaunchDevOps: () => void;
}

export const PlatformSection: React.FC<PlatformSectionProps> = ({
  toolUrls,
  onLaunchDevOps,
}) => {
  const [activeFamily, setActiveFamily] = useState<PhaseKey | null>(null);
  const [hoveredTheme, setHoveredTheme] = useState<PhaseKey | null>(null);
  const [activePosture, setActivePosture] = useState<PostureKey>("overview");
  const [cardPostures, setCardPostures] = useState<Record<string, PostureKey>>({});
  const [searchTerm, setSearchTerm] = useState("");
  const [ladderIdx, setLadderIdx] = useState(0);

  const searchRef = useRef<HTMLInputElement>(null);
  const hoverIntentRef = useRef<number | null>(null);
  const leaveRef = useRef<number | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        document.activeElement !== searchRef.current &&
        !(document.activeElement instanceof HTMLInputElement) &&
        !(document.activeElement instanceof HTMLTextAreaElement)
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === "Escape") {
        if (searchTerm) {
          setSearchTerm("");
        } else if (activeFamily) {
          setActiveFamily(null);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [searchTerm, activeFamily]);

  const clearTimers = () => {
    if (hoverIntentRef.current) {
      window.clearTimeout(hoverIntentRef.current);
      hoverIntentRef.current = null;
    }
    if (leaveRef.current) {
      window.clearTimeout(leaveRef.current);
      leaveRef.current = null;
    }
  };

  const revealedTheme: PhaseKey | null = hoveredTheme || activeFamily;
  const q = searchTerm.trim().toLowerCase();
  const showPostureGrid =
    !q && activePosture !== "overview" && !activeFamily && !hoveredTheme;

  const filteredModules = q
    ? MODULES.filter((m) => {
        if (activeFamily && m.family !== activeFamily) return false;
        const pText = m.postures.map((p) => `${p.label} ${p.text}`).join(" ");
        return `${m.name} ${m.sub} ${m.familyLabel} ${m.carriedBy} ${m.desc} ${pText}`
          .toLowerCase()
          .includes(q);
      })
    : showPostureGrid
    ? MODULES.filter((m) => m.postures.some((p) => p.key === activePosture))
    : [];

  const renderCapability = (m: PlatformModule, showPhaseLabel: boolean) => {
    const effKey = cardPostures[m.id] || activePosture;
    const matched =
      effKey !== "overview" ? m.postures.find((p) => p.key === effKey) : null;
    const url = (toolUrls[m.id] || "").trim();

    return (
      <article className={`cap-col fam-${m.family}`} key={m.id}>
        <div className="cap-top">
          <div className="cap-id">
            <div className="mod-icon" aria-hidden="true">
              <ModuleIcon id={m.id} />
            </div>
            <div>
              <div className="mod-name">{m.name}</div>
              <div className="mod-sub">{m.sub}</div>
            </div>
          </div>
          {showPhaseLabel && (
            <span className="cap-phase-label">{m.familyLabel}</span>
          )}
        </div>

        <p className="cap-desc">
          {matched ? (
            <>
              <strong>{matched.label}:</strong> {matched.text}
            </>
          ) : (
            m.desc
          )}
        </p>

        <div className="cap-postures" role="group" aria-label={`${m.name} postures`}>
          {m.postures.map((p) => {
            const isActive = effKey === p.key;
            return (
              <button
                key={p.key}
                type="button"
                className={`posture-chip ${isActive ? "active" : ""}`}
                aria-pressed={isActive}
                onClick={(e) => {
                  e.stopPropagation();
                  setCardPostures((prev) => ({
                    ...prev,
                    [m.id]: effKey === p.key ? "overview" : p.key,
                  }));
                }}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        <div className="cap-foot">
          {m.id === "x-devops" ? (
            <>
              <span className="cap-live">{m.liveLabel || "Live API Feed"}</span>
              <button
                className="mod-launch"
                type="button"
                onClick={onLaunchDevOps}
              >
                Launch
                <ArrowUpRightIcon size={11} />
              </button>
            </>
          ) : (
            <>
              {url ? (
                <span className="cap-live">{m.liveLabel || "Live Demo"}</span>
              ) : (
                <span className="cap-carrier">{m.carriedBy}</span>
              )}

              {url ? (
                <a
                  className="mod-launch"
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Launch
                  <ArrowUpRightIcon size={11} />
                </a>
              ) : (
                <button
                  className="mod-launch is-disabled"
                  type="button"
                  disabled
                  title="Demo link not configured yet"
                >
                  Launch
                </button>
              )}
            </>
          )}
        </div>
      </article>
    );
  };

  const activePhaseMeta = revealedTheme
    ? PHASES.find((p) => p.key === revealedTheme) || null
    : null;
  const activePhaseMods = revealedTheme
    ? MODULES.filter((m) => m.family === revealedTheme)
    : [];
  const activeLadder = LADDER_LEVELS[ladderIdx];

  return (
    <>
      {/* Band 1: White surface — Three Phases & Capabilities (mirrors connectedxinc.com Solutions band) */}
      <section className="section-band band-white" id="platform">
        <div className="container">
          <div className="section-head">
            <div>
              <h2 className="section-title">Three Phases, One Spine</h2>
              <span className="title-rule" aria-hidden="true" />
              <p className="section-sub">
                Select a phase to inspect its capabilities, or filter by who runs each step.
              </p>
            </div>

            <div className="platform-controls">
              <div
                className="seg-control"
                role="group"
                aria-label="Filter by execution posture"
              >
                {POSTURE_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    className={`seg-btn ${activePosture === opt.key ? "active" : ""}`}
                    aria-pressed={activePosture === opt.key}
                    onClick={() => {
                      setActivePosture(opt.key);
                      setCardPostures({});
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="search-wrap">
                <SearchIcon size={14} className="search-icon" />
                <input
                  ref={searchRef}
                  className="search-input"
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search capabilities..."
                  aria-label="Search capabilities"
                />
                {searchTerm ? (
                  <button
                    className="search-clear"
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                      setSearchTerm("");
                      searchRef.current?.focus();
                    }}
                  >
                    <CloseIcon size={12} />
                  </button>
                ) : (
                  <span className="search-kbd" aria-hidden="true">
                    /
                  </span>
                )}
              </div>
            </div>
          </div>

          {!q && (
            <div
              className="family-showcase"
              aria-label="Lifecycle phases"
              onMouseEnter={() => {
                if (leaveRef.current) {
                  window.clearTimeout(leaveRef.current);
                  leaveRef.current = null;
                }
              }}
              onMouseLeave={() => {
                if (hoverIntentRef.current) {
                  window.clearTimeout(hoverIntentRef.current);
                  hoverIntentRef.current = null;
                }
                if (hoveredTheme) {
                  leaveRef.current = window.setTimeout(() => {
                    leaveRef.current = null;
                    setHoveredTheme(null);
                  }, 90);
                }
              }}
            >
              <div className={`family-cards-row ${revealedTheme ? "has-active" : ""}`}>
                {PHASES.map((phase) => {
                  const isCurrent = revealedTheme === phase.key;
                  return (
                    <button
                      key={phase.key}
                      type="button"
                      className={`family-card ${isCurrent ? "is-active" : ""}`}
                      data-theme={phase.key}
                      aria-expanded={isCurrent}
                      onMouseEnter={() => {
                        if (leaveRef.current) {
                          window.clearTimeout(leaveRef.current);
                          leaveRef.current = null;
                        }
                        if (activeFamily || activePosture !== "overview") return;
                        if (!hoveredTheme) {
                          setHoveredTheme(phase.key);
                        } else if (hoveredTheme !== phase.key) {
                          if (hoverIntentRef.current) {
                            window.clearTimeout(hoverIntentRef.current);
                          }
                          hoverIntentRef.current = window.setTimeout(() => {
                            hoverIntentRef.current = null;
                            setHoveredTheme(phase.key);
                          }, 110);
                        }
                      }}
                      onMouseLeave={() => {
                        if (hoverIntentRef.current) {
                          window.clearTimeout(hoverIntentRef.current);
                          hoverIntentRef.current = null;
                        }
                      }}
                      onFocus={() => {
                        if (!activeFamily && activePosture === "overview") {
                          clearTimers();
                          setHoveredTheme(phase.key);
                        }
                      }}
                      onClick={() => {
                        clearTimers();
                        setHoveredTheme(null);
                        setActiveFamily((prev) =>
                          prev === phase.key ? null : phase.key
                        );
                      }}
                    >
                      <div>
                        <div className="family-card-top">
                          <div className="family-card-id">
                            <span className="phase-icon" aria-hidden="true">
                              <PhaseIcon phase={phase.key} />
                            </span>
                            <span className="family-card-title">{phase.label}</span>
                          </div>
                          <span className="family-chevron" aria-hidden="true">
                            <ChevronDownIcon size={15} />
                          </span>
                        </div>
                        <p className="family-card-desc">{phase.desc}</p>
                      </div>
                      <div className="family-card-foot">
                        <span>{phase.footerLabel}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {activePhaseMeta && (
                <div
                  className={`family-shelf shelf-${activePhaseMeta.key}`}
                  aria-live="polite"
                >
                  <div className="shelf-head">
                    <div className="shelf-title-group">
                      <h3 className="shelf-title">{activePhaseMeta.title}</h3>
                      <span className="shelf-summary">
                        {activePhaseMeta.summary}
                      </span>
                    </div>
                    {activeFamily && (
                      <button
                        className="shelf-close-btn"
                        type="button"
                        onClick={() => {
                          setActiveFamily(null);
                          setHoveredTheme(null);
                        }}
                      >
                        Close <CloseIcon size={11} />
                      </button>
                    )}
                  </div>
                  <div className="shelf-cols" data-cols={activePhaseMods.length}>
                    {activePhaseMods.map((m) => renderCapability(m, false))}
                  </div>
                </div>
              )}
            </div>
          )}

          {(q || showPostureGrid) && filteredModules.length > 0 && (
            <div
              className="filtered-grid"
              data-cols={
                filteredModules.length === 1
                  ? "1"
                  : filteredModules.length === 2
                  ? "2"
                  : undefined
              }
            >
              {filteredModules.map((m) => renderCapability(m, true))}
            </div>
          )}

          {q && filteredModules.length === 0 && (
            <div className="empty-state" aria-live="polite">
              <h3>No matching capabilities</h3>
              <p>
                Clear your search query or reset filters to return to the three lifecycle phases.
              </p>
              <button
                className="btn-secondary"
                type="button"
                onClick={() => {
                  setSearchTerm("");
                  setActiveFamily(null);
                  setActivePosture("overview");
                }}
              >
                Reset Filters
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Band 2: Dark Charcoal #1b1c1e — X-Control Autonomy Spine (mirrors connectedxinc.com Our Approach band) */}
      <section className="section-band band-charcoal" id="xcontrol">
        <div className="container">
          <div className="section-head">
            <div>
              <h2 className="section-title">X-Control Autonomy Spine</h2>
              <span className="title-rule is-amber" aria-hidden="true" />
              <p className="section-sub">
                Guardrails in code, token metering per outcome, and paired delivery pods.
              </p>
            </div>
            <span className="ladder-active-label">{activeLadder.label}</span>
          </div>

          <div className="xcontrol-panel">
            <div className="xcontrol-header">
              <div className="xcontrol-title-row">
                <span className="xcontrol-icon" aria-hidden="true">
                  <ShieldCheckIcon size={17} />
                </span>
                <span className="xcontrol-title">Progressive Autonomy Ladder</span>
              </div>
              <span className="ladder-criteria-text">
                Scored on: Blast Radius · Reversibility · Time Sensitivity · Regulatory · Trust History
              </span>
            </div>

            <div className="ladder-rail" aria-hidden="true">
              <div
                className="ladder-fill"
                style={{ width: activeLadder.pct }}
              />
            </div>

            <div className="ladder-tabs" role="group" aria-label="Autonomy levels L1 to L4">
              {LADDER_LEVELS.map((lvl, idx) => (
                <button
                  key={lvl.code}
                  type="button"
                  className={`ladder-btn ${ladderIdx === idx ? "active" : ""}`}
                  aria-pressed={ladderIdx === idx}
                  onClick={() => setLadderIdx(idx)}
                >
                  <b>{lvl.shortTitle}</b>
                  <span>{lvl.shortDesc}</span>
                </button>
              ))}
            </div>

            <div className="ladder-footer">
              <span>
                <strong>{activeLadder.gatePrefix}</strong> {activeLadder.gateDetail}
              </span>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
