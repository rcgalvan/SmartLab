import { createContext, useContext, useState, useEffect } from "react";
import { auth } from "../firebase";
import { onAuthStateChanged } from "firebase/auth";
import {
  authGuard,
  clearLocalData,
  logoutSession,
  signInEmail,
  startSession,
} from "../dataLayer";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (authGuard.suppress) return;
      if (fbUser) {
        const res = await startSession(fbUser);
        if (res.error) {
          alert(res.error);
          await logoutSession();
          setUser(null);
        } else {
          setUser(res.user);
        }
      } else {
        clearLocalData();
        setUser(null);
      }
      setAuthLoading(false);
    });
    return unsub;
  }, []);

  const login = async (email, password) => {
    const res = await signInEmail(email, password);
    if (res && res.user && !auth.currentUser) {
      const sRes = await startSession(res.user);
      if (!sRes.error) {
        setUser(sRes.user);
        return { user: sRes.user };
      } else {
        return { error: sRes.error };
      }
    }
    return res;
  };

  const logout = async () => {
    try {
      sessionStorage.removeItem("smartlab_active_page");
    } catch (e) {}
    await logoutSession();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, authLoading, login, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}

