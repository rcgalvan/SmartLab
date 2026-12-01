import { useState, useEffect, useRef, useCallback } from "react";

const SCROLL_THRESHOLD = 220;

/**
 * Reusable global BackToTop floating button.
 * Supports both window scrolling and internally scrollable containers
 * (dashboards, long tables, and modal bodies) with rAF throttling and full cleanup.
 */
export default function BackToTop() {
  const [visible, setVisible] = useState(false);
  const activeTargetRef = useRef(null);
  const rafRef = useRef(null);

  const checkScrollState = useCallback((eventTarget) => {
    const winY = window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;

    // If an element container is being scrolled, track it
    if (
      eventTarget &&
      eventTarget !== document &&
      eventTarget !== window &&
      typeof eventTarget.scrollTop === "number"
    ) {
      if (eventTarget.scrollTop > SCROLL_THRESHOLD) {
        activeTargetRef.current = eventTarget;
        setVisible(true);
        return;
      }
      if (activeTargetRef.current === eventTarget && eventTarget.scrollTop <= SCROLL_THRESHOLD) {
        activeTargetRef.current = null;
      }
    }

    // Check if previously tracked container is still scrolled
    if (activeTargetRef.current && document.contains(activeTargetRef.current)) {
      if (activeTargetRef.current.scrollTop > SCROLL_THRESHOLD) {
        setVisible(true);
        return;
      }
      activeTargetRef.current = null;
    } else {
      activeTargetRef.current = null;
    }

    setVisible(winY > SCROLL_THRESHOLD);
  }, []);

  useEffect(() => {
    const handleScroll = (e) => {
      const target = e?.target;
      if (rafRef.current) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        checkScrollState(target);
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    document.addEventListener("scroll", handleScroll, { passive: true, capture: true });

    // Initial check in case page loaded mid-scroll
    checkScrollState(null);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      document.removeEventListener("scroll", handleScroll, { capture: true });
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [checkScrollState]);

  // Global background scroll lock while any .modal-bg is open
  useEffect(() => {
    const updateBodyLock = () => {
      const hasOpenModal = Boolean(document.querySelector(".modal-bg"));
      document.body.style.overflow = hasOpenModal ? "hidden" : "";
    };

    updateBodyLock();
    const observer = new MutationObserver(() => {
      updateBodyLock();
    });
    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      document.body.style.overflow = "";
    };
  }, []);

  const scrollToTop = () => {
    const target = activeTargetRef.current;
    if (target && document.contains(target) && typeof target.scrollTo === "function") {
      target.scrollTo({ top: 0, behavior: "smooth" });
    }
    if ((window.scrollY || document.documentElement.scrollTop || 0) > 0) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    setVisible(false);
    activeTargetRef.current = null;
  };

  if (!visible) return null;

  return (
    <button
      type="button"
      className="back-to-top-btn"
      onClick={scrollToTop}
      aria-label="Back to top"
      title="Back to top"
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <polyline points="18 15 12 9 6 15" />
      </svg>
    </button>
  );
}
