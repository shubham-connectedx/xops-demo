import React from "react";
import { ArrowLeftIcon, MoonIcon, SunIcon } from "./Icons";

interface HeaderProps {
  darkMode: boolean;
  onToggleTheme: () => void;
  activeSection: string;
  view: "home" | "devops";
  onNavigateHome: () => void;
  onOpenDevOps: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  darkMode,
  onToggleTheme,
  activeSection,
  view,
  onNavigateHome,
  onOpenDevOps,
}) => {
  return (
    <header className="navbar">
      <div className="container nav-inner">
        <a
          className="brand"
          href="#top"
          aria-label="ConnectedX X-Ops Home"
          onClick={(e) => {
            if (view !== "home") {
              e.preventDefault();
              onNavigateHome();
            }
          }}
        >
          <img
            className="brand-logo brand-logo-light"
            src={`${import.meta.env.BASE_URL}assets/connectedx-logo.png`}
            alt="ConnectedX"
            width={166}
            height={22}
          />
          <img
            className="brand-logo brand-logo-dark"
            src={`${import.meta.env.BASE_URL}assets/connectedx-logo-dark.png`}
            alt="ConnectedX"
            width={166}
            height={22}
          />
          <span className="brand-div" aria-hidden="true" />
          <span className="xops-wordmark">
            <span className="xops-x">X</span>-Ops
          </span>
        </a>

        {view === "home" ? (
          <nav className="nav-links" aria-label="Section navigation">
            <a
              href="#platform"
              className={activeSection === "platform" ? "active" : ""}
            >
              Platform
            </a>
            <a
              href="#xcontrol"
              className={activeSection === "xcontrol" ? "active" : ""}
            >
              X-Control
            </a>
            <button
              type="button"
              className="nav-btn-link"
              onClick={onOpenDevOps}
            >
              DevOps Live API
            </button>
            <a
              href="#method"
              className={activeSection === "method" ? "active" : ""}
            >
              Deliverables
            </a>
          </nav>
        ) : (
          <nav className="nav-links" aria-label="Workspace navigation">
            <button
              type="button"
              className="nav-btn-link"
              onClick={onNavigateHome}
            >
              <ArrowLeftIcon size={14} />
              Back to Platform
            </button>
            <span className="nav-active-crumb">DevOps · Live API</span>
          </nav>
        )}

        <div className="nav-actions">
          <button
            className="icon-btn"
            type="button"
            onClick={onToggleTheme}
            aria-pressed={darkMode}
            aria-label={
              darkMode ? "Switch to light theme" : "Switch to dark theme"
            }
            title={
              darkMode ? "Switch to light theme" : "Switch to dark theme"
            }
          >
            {darkMode ? <SunIcon size={16} /> : <MoonIcon size={16} />}
          </button>
        </div>
      </div>
    </header>
  );
};
