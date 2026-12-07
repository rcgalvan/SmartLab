import React from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

/**
 * Error Boundary wrapping each role portal so an unexpected render error
 * shows a friendly recovery screen instead of crashing the entire app.
 */
export default class PortalErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || "An unexpected interface error occurred.",
    };
  }

  componentDidCatch(error, info) {
    console.error("[SmartLab PortalErrorBoundary]", error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, message: "" });
    if (typeof window !== "undefined") {
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: "60vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
          }}
        >
          <div className="card" style={{ maxWidth: 480, width: "100%" }}>
            <div className="card-b" style={{ textAlign: "center", padding: "32px 24px" }}>
              <AlertTriangle size={40} style={{ color: "#dc2626", marginBottom: 12 }} />
              <h2 style={{ margin: "0 0 8px", color: "#0f172a" }}>Something went wrong</h2>
              <p className="ts tm" style={{ marginBottom: 18 }}>
                We encountered an unexpected issue loading this view. Your saved data is safe.
              </p>
              <button type="button" className="btn btn-primary btn-sm" onClick={this.handleReset}>
                <RefreshCw size={14} /> Reload Page
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
