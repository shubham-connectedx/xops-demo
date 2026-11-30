import React, { useState } from "react";
import { DELIVERABLES, MODULES } from "../data/platform";
import { CloseIcon, DeliverableIcon, SlidersIcon } from "./Icons";

interface DeliverablesFooterProps {
  showDeliverables: boolean;
  toolUrls: Record<string, string>;
  onSaveUrls: (next: Record<string, string>) => void;
  onResetUrls: () => void;
}

export const DeliverablesFooter: React.FC<DeliverablesFooterProps> = ({
  showDeliverables,
  toolUrls,
  onSaveUrls,
  onResetUrls,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [draftUrls, setDraftUrls] = useState<Record<string, string>>(toolUrls);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 2800);
  };

  const openModal = () => {
    setDraftUrls({ ...toolUrls });
    setError("");
    setModalOpen(true);
  };

  const handleSave = () => {
    for (const m of MODULES) {
      const val = (draftUrls[m.id] || "").trim();
      if (val && !/^https?:\/\//i.test(val)) {
        setError(`"${m.name}" URL must start with http:// or https://`);
        return;
      }
    }
    onSaveUrls(draftUrls);
    setModalOpen(false);
    showToast("Tool URLs saved locally.");
  };

  const handleReset = () => {
    onResetUrls();
    setModalOpen(false);
    showToast("Restored default URLs.");
  };

  return (
    <>
      {showDeliverables && (
        <section className="section-band band-gray" id="method">
          <div className="container">
            <div className="section-head">
              <div>
                <h2 className="section-title">
                  Four Decision Artifacts, Yours to Keep
                </h2>
                <span className="title-rule" aria-hidden="true" />
                <p className="section-sub">
                  Durable model, autonomy, context, and unit-economics records delivered on your estate with zero lock-in.
                </p>
              </div>
            </div>

            <div className="deliverables-strip">
              {DELIVERABLES.map((item) => (
                <article className="deliverable-col" key={item.id}>
                  <div>
                    <div className="deliverable-head">
                      <span className="deliverable-icon" aria-hidden="true">
                        <DeliverableIcon id={item.id} />
                      </span>
                      <h3>{item.title}</h3>
                    </div>
                    <p>{item.desc}</p>
                  </div>
                  <div className="deliverable-output">{item.output}</div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Solid #046eb4 ConnectedX Brand Blue Footer (matching connectedxinc.com) */}
      <footer className="cx-footer">
        <div className="container footer-inner">
          <div className="footer-brand">
            <img
              className="footer-logo"
              src={`${import.meta.env.BASE_URL}assets/connectedx-logo-dark.png`}
              alt="ConnectedX"
              width={136}
              height={18}
            />
            <span className="footer-div" aria-hidden="true" />
            <span className="footer-wordmark">X-Ops</span>
            <span className="footer-meta">· Platform (v8.2)</span>
          </div>

          <div className="footer-right">
            {toast && (
              <span className="footer-toast" role="status" aria-live="polite">
                {toast}
              </span>
            )}
            <a
              className="footer-link"
              href="https://connectedxinc.com/"
              target="_blank"
              rel="noopener noreferrer"
            >
              connectedxinc.com
            </a>
            <button
              className="footer-btn"
              type="button"
              onClick={openModal}
            >
              <SlidersIcon size={13} />
              Configure Tool URLs
            </button>
          </div>
        </div>
      </footer>

      {modalOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cfgTitle"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="modal-card">
            <div className="modal-head">
              <div>
                <h2 id="cfgTitle" className="modal-title">
                  Configure External Tool URLs
                </h2>
                <p className="modal-sub">
                  Override Launch URLs in local browser storage (saved across views).
                </p>
              </div>
              <button
                className="icon-btn"
                type="button"
                aria-label="Close modal"
                onClick={() => setModalOpen(false)}
              >
                <CloseIcon size={14} />
              </button>
            </div>

            {error && (
              <div className="modal-error" role="alert">
                {error}
              </div>
            )}

            <div className="modal-rows">
              {MODULES.map((m) => (
                <div className="modal-row" key={m.id}>
                  <label htmlFor={`url-${m.id}`}>{m.name}</label>
                  <input
                    id={`url-${m.id}`}
                    type="url"
                    value={draftUrls[m.id] || ""}
                    placeholder={
                      m.id === "x-devops"
                        ? "Handled in-app via FastAPI"
                        : "Leave empty to keep disabled"
                    }
                    onChange={(e) =>
                      setDraftUrls((prev) => ({
                        ...prev,
                        [m.id]: e.target.value,
                      }))
                    }
                  />
                </div>
              ))}
            </div>

            <div className="modal-actions">
              <button className="btn-secondary" type="button" onClick={handleReset}>
                Reset
              </button>
              <button
                className="btn-secondary"
                type="button"
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </button>
              <button className="btn-primary" type="button" onClick={handleSave}>
                Save URLs
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
