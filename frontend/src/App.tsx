import React, { useEffect, useState } from "react";
import { fetchHealth, type HealthResponse } from "./api";
import { DeliverablesFooter } from "./components/DeliverablesFooter";
import { Header } from "./components/Header";
import { LiveInsightsSection } from "./components/LiveInsightsSection";
import { PlatformSection } from "./components/PlatformSection";
import {
  DEFAULT_TOOL_URLS,
  STORAGE_KEY,
  THEME_KEY,
} from "./data/platform";

function readStoredUrls(): Record<string, string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_TOOL_URLS };
    const parsed = JSON.parse(raw) as Record<string, string>;
    return { ...DEFAULT_TOOL_URLS, ...parsed };
  } catch {
    return { ...DEFAULT_TOOL_URLS };
  }
}

function readInitialView(): "home" | "devops" {
  return window.location.hash === "#devops" ? "devops" : "home";
}

export const App: React.FC = () => {
  const [view, setView] = useState<"home" | "devops">(readInitialView);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === "dark";
    } catch {
      return false;
    }
  });
  const [toolUrls, setToolUrls] = useState<Record<string, string>>(readStoredUrls);
  const [activeSection, setActiveSection] = useState<string>("platform");
  const [health, setHealth] = useState<HealthResponse | null>(null);

  useEffect(() => {
    const onHashChange = () => {
      setView(window.location.hash === "#devops" ? "devops" : "home");
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    document.body.classList.toggle("theme-dark", darkMode);
    document.documentElement.classList.toggle("theme-dark", darkMode);
    try {
      localStorage.setItem(THEME_KEY, darkMode ? "dark" : "light");
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  useEffect(() => {
    fetchHealth()
      .then(setHealth)
      .catch(() => setHealth(null));
  }, []);

  useEffect(() => {
    if (view !== "home") return;
    const sections = ["platform", "xcontrol", "method"]
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (!("IntersectionObserver" in window) || sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        }
      },
      { rootMargin: "-25% 0px -60% 0px", threshold: 0 }
    );

    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [view]);

  const openDevOps = () => {
    if (window.location.hash !== "#devops") {
      window.location.hash = "devops";
    }
    setView("devops");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const navigateHome = () => {
    if (window.location.hash === "#devops") {
      window.history.pushState(null, "", window.location.pathname);
    }
    setView("home");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSaveUrls = (next: Record<string, string>) => {
    setToolUrls(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const handleResetUrls = () => {
    setToolUrls({ ...DEFAULT_TOOL_URLS });
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  };

  return (
    <>
      <Header
        darkMode={darkMode}
        onToggleTheme={() => setDarkMode((prev) => !prev)}
        activeSection={activeSection}
        view={view}
        onNavigateHome={navigateHome}
        onOpenDevOps={openDevOps}
      />

      <main id="top">
        {view === "home" ? (
          <>
            <section className="hero">
              <div className="container">
                <div className="hero-top">
                  <h1>
                    Engineering intelligence on the <em>estate you already run</em>
                  </h1>
                  <p className="hero-lead">
                    Three phases, one adoption path: AI agents handle repeatable execution while your engineers own judgement across Assess, Automate, and Autonomize under one X-Control spine.
                  </p>
                </div>

                <div
                  className="outcomes-ledger outcomes-hero"
                  aria-label="Key operational benchmarks"
                >
                  <div className="outcome-cell is-orange">
                    <span className="outcome-val">20%</span>
                    <span className="outcome-label">
                      Dependency &amp; debt risk surfaced
                    </span>
                  </div>
                  <div className="outcome-cell is-blue">
                    <span className="outcome-val">+28%</span>
                    <span className="outcome-label">
                      First-time gated pipeline fix
                    </span>
                  </div>
                  <div className="outcome-cell is-green">
                    <span className="outcome-val">8%–18%</span>
                    <span className="outcome-label">
                      Cloud &amp; token spend impact
                    </span>
                  </div>
                  <div className="outcome-cell is-green">
                    <span className="outcome-val">35 &rarr; 9 min</span>
                    <span className="outcome-label">
                      Evidence-linked incident triage
                    </span>
                  </div>
                </div>
              </div>
            </section>

            <PlatformSection
              toolUrls={toolUrls}
              onLaunchDevOps={openDevOps}
            />

            <DeliverablesFooter
              showDeliverables
              toolUrls={toolUrls}
              onSaveUrls={handleSaveUrls}
              onResetUrls={handleResetUrls}
            />
          </>
        ) : (
          <>
            <LiveInsightsSection
              apiHealthy={Boolean(health)}
              repoName={health?.repo}
              onBack={navigateHome}
            />
            <DeliverablesFooter
              showDeliverables={false}
              toolUrls={toolUrls}
              onSaveUrls={handleSaveUrls}
              onResetUrls={handleResetUrls}
            />
          </>
        )}
      </main>
    </>
  );
};
