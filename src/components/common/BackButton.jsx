import { ArrowLeft } from "lucide-react";
import { useRouter } from "../../hooks/useRouter";

/**
 * Reusable BackButton component for SMARTLAB.
 * Provides consistent, accessible, and functional back-navigation across all pages.
 *
 * @param {string} label - Text label (e.g., "Back to Dashboard", "Back to Subjects").
 * @param {string} fallback - Route to navigate to if history is empty (e.g., "/instructor/dashboard").
 * @param {function} onBack - Optional custom callback (e.g., () => setPage("dashboard")).
 * @param {object} style - Optional inline styling.
 * @param {string} className - Optional CSS classes.
 */
export default function BackButton({
  label = "Back",
  fallback = "/",
  onBack,
  style,
  className = "",
}) {
  const router = useRouter();

  const handleClick = (e) => {
    e.preventDefault();
    if (onBack) {
      onBack();
      return;
    }
    // Check if browser history has a previous page in this domain
    if (window.history.length > 1 && document.referrer && document.referrer.includes(window.location.host)) {
      window.history.back();
    } else if (router?.navigate && fallback) {
      router.navigate(fallback);
    } else if (fallback) {
      window.location.href = fallback;
    } else if (window.history.length > 1) {
      window.history.back();
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={label || "Back"}
      className={`btn-back ${className}`.trim()}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "6px 12px",
        fontSize: "0.84rem",
        fontWeight: 600,
        color: "var(--p, #2563eb)",
        background: "rgba(37, 99, 235, 0.08)",
        border: "1px solid rgba(37, 99, 235, 0.2)",
        borderRadius: 8,
        cursor: "pointer",
        marginBottom: 16,
        transition: "all 0.15s ease",
        fontFamily: "inherit",
        ...style,
      }}
      title={`Return to ${label.replace(/^Back to /i, "")}`}
    >
      <ArrowLeft size={15} strokeWidth={2} aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}

