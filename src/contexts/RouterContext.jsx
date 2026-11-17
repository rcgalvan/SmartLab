import { createContext, useContext, useState, useEffect, useCallback } from "react";

export const RouterContext = createContext(null);

// Helper to match path patterns with parameters like /instructor/generate-questions/:topicId
export function matchPath(pattern, pathname) {
  if (pattern === "*") return { match: true, params: {} };
  if (pattern === pathname) return { match: true, params: {} };

  const patternSegments = pattern.split("/").filter(Boolean);
  const pathSegments = pathname.split("/").filter(Boolean);

  if (patternSegments.length !== pathSegments.length) {
    return { match: false, params: {} };
  }

  const params = {};
  for (let i = 0; i < patternSegments.length; i++) {
    const pSeg = patternSegments[i];
    const aSeg = pathSegments[i];

    if (pSeg.startsWith(":")) {
      const paramName = pSeg.slice(1);
      params[paramName] = aSeg;
    } else if (pSeg !== aSeg) {
      return { match: false, params: {} };
    }
  }

  return { match: true, params };
}

export function RouterProvider({ children }) {
  const [pathname, setPathname] = useState(() => {
    if (typeof window !== "undefined") {
      const current = window.location.pathname;
      if (current && current !== "/") return current;
      // Fallback to tab's stored active page if on root
      try {
        const stored = sessionStorage.getItem("smartlab_active_page");
        if (stored && stored.startsWith("/")) return stored;
      } catch (e) {}
    }
    return "/";
  });

  const navigate = useCallback((to, { replace = false } = {}) => {
    if (typeof window === "undefined") return;

    if (to !== window.location.pathname) {
      if (replace) {
        window.history.replaceState(null, "", to);
      } else {
        window.history.pushState(null, "", to);
      }
    }
    try {
      sessionStorage.setItem("smartlab_active_page", to);
    } catch (e) {}
    setPathname(to);
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      const current = window.location.pathname;
      try {
        sessionStorage.setItem("smartlab_active_page", current);
      } catch (e) {}
      setPathname(current);
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  return (
    <RouterContext.Provider value={{ pathname, navigate, location: { pathname } }}>
      {children}
    </RouterContext.Provider>
  );
}

export function useRouter() {
  const ctx = useContext(RouterContext);
  if (!ctx) throw new Error("useRouter must be used within a RouterProvider");
  return ctx;
}

export function useNavigate() {
  const { navigate } = useRouter();
  return navigate;
}

export function useLocation() {
  const { location } = useRouter();
  return location;
}

export function Link({ to, children, className = "", style, onClick, ...props }) {
  const { navigate } = useRouter();

  const handleClick = (e) => {
    e.preventDefault();
    if (onClick) onClick(e);
    navigate(to);
  };

  return (
    <a href={to} onClick={handleClick} className={className} style={style} {...props}>
      {children}
    </a>
  );
}

export function Navigate({ to, replace = true }) {
  const { navigate } = useRouter();

  useEffect(() => {
    navigate(to, { replace });
  }, [to, replace, navigate]);

  return null;
}

