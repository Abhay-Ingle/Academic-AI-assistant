import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, postJson } from "./api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const data = await api("/api/auth/me");
    setUser(data.user);
    return data.user;
  }, []);

  useEffect(() => {
    let active = true;
    api("/api/auth/me")
      .then((data) => {
        if (active) setUser(data.user);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const data = await postJson("/api/auth/login", credentials);
    setUser(data.user);
  }, []);

  const register = useCallback(async (details) => {
    const data = await postJson("/api/auth/register", details);
    setUser(data.user);
  }, []);

  const logout = useCallback(async () => {
    await postJson("/api/auth/logout", {});
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, refreshUser }),
    [user, loading, login, register, logout, refreshUser],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider.");
  return context;
}
