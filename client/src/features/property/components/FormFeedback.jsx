import { Check, CircleAlert, X } from "lucide-react";
const FormFeedback = ({ error, success, onDismissError }) => (
  <>
    {error && (
      <div
        className="dashboard-panel"
        style={{
          marginBottom: "1rem",
          borderLeft: "4px solid var(--brand-black)",
          background: "var(--danger-soft)",
          display: "flex",
          alignItems: "center",
          gap: "0.75rem",
          padding: "0.85rem 1rem",
        }}
      >
        <CircleAlert size={18} color="var(--brand-black)" aria-hidden="true" />
        <span style={{ fontSize: "0.88rem", fontWeight: 600, color: "var(--text-primary)", flex: 1 }}>{error}</span>
        {onDismissError && (
          <button
            onClick={onDismissError}
            className="icon-button"
            style={{ width: "28px", height: "28px", border: "none", background: "transparent" }}
            aria-label="Dismiss error"
          >
            <X size={14} aria-hidden="true" />
          </button>
        )}
      </div>
    )}
    {success && (
      <div
        className="dashboard-panel"
        style={{
          marginBottom: "1rem",
          borderLeft: "4px solid var(--brand-blue)",
          background: "var(--success-soft)",
          display: "flex",
          alignItems: "center",
          gap: "0.75rem",
          padding: "0.85rem 1rem",
        }}
      >
        <Check size={18} color="var(--brand-blue)" aria-hidden="true" />
        <span style={{ fontSize: "0.88rem", fontWeight: 600, flex: 1 }}>{success}</span>
      </div>
    )}
  </>
);

export default FormFeedback;