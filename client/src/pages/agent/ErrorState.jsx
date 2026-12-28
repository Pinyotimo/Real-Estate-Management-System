import { TriangleAlert } from "lucide-react";
const ErrorState = ({ error, onRetry }) => (
  <div className="dashboard-shell">
    <div className="dashboard-panel agent-error-panel animate-fade-in">
      <div style={{
        width: "56px",
        height: "56px",
        borderRadius: "50%",
        background: "var(--danger-soft)",
        display: "grid",
        placeItems: "center",
        margin: "0 auto 1rem",
        color: "var(--brand-black)"
      }}>
        <TriangleAlert size={24} aria-hidden="true" />
      </div>
      <p style={{ fontSize: "1rem", fontWeight: 700, color: "var(--text-primary)", marginBottom: "0.5rem" }}>
        Dashboard Unavailable
      </p>
      <p style={{ fontSize: "0.88rem", color: "var(--text-muted)", marginBottom: "1.25rem", maxWidth: "360px" }}>
        {error}
      </p>
      <button className="dashboard-btn" onClick={onRetry}>
        Retry Connection
      </button>
    </div>
  </div>
);

export default ErrorState;