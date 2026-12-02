import { useState, useEffect } from "react";
import Spinner from "./Spinner";
import AppIcon from "./AppIcon";

export default function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title,
  message,
  requireTextMatch,
  confirmLabel,
  danger,
  icon,
}) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) setText("");
  }, [open]);

  if (!open) return null;

  const matchOk = !requireTextMatch || text.trim() === requireTextMatch;
  const handle = () => {
    setBusy(true);
    setTimeout(() => {
      onConfirm();
      setBusy(false);
    }, 350);
  };

  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal modal-sm" onClick={(e) => e.stopPropagation()}>
        <div className="modal-h">
          <h3 style={{ margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
            {icon || <AppIcon name={danger ? "alert" : "help"} size={18} style={{ color: danger ? "#dc2626" : "#2D5F9F" }} />} {title}
          </h3>
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close confirmation dialog">
            <AppIcon name="close" size={16} />
          </button>
        </div>
        <div className="modal-b">
          <div
            className={danger ? "danger-box" : "alert al-info"}
            style={{ marginBottom: requireTextMatch ? 16 : 0 }}
          >
            <p className="ts" style={{ color: danger ? "var(--err)" : "var(--p)", margin: 0 }}>
              {message}
            </p>
          </div>
          {requireTextMatch && (
            <div className="fg mt16">
              <label className="fl">
                Type <strong>{requireTextMatch}</strong> to confirm
              </label>
              <input
                className="fc confirm-input"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={requireTextMatch}
                autoFocus
              />
            </div>
          )}
          <div className="fac gap8 mt16">
            <button
              className={"btn " + (danger ? "btn-danger" : "btn-primary")}
              disabled={!matchOk || busy}
              onClick={handle}
              style={{ flex: 1 }}
            >
              {busy ? (
                <>
                  <Spinner /> Processing...
                </>
              ) : (
                confirmLabel || "Confirm"
              )}
            </button>
            <button className="btn btn-ghost" onClick={onClose} style={{ flex: 1 }}>
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

