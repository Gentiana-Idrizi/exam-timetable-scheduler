import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, getToken, setToken, setUnauthorizedHandler } from "../api/client";
import type { AuthUser, Role } from "../api/types";
import { t } from "../i18n";

export type { Role } from "../api/types";

export interface User extends AuthUser {
  initials: string;
}

interface AuthContextValue {
  user: User | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (data: { email: string; password: string; name: string; studentCode?: string }) => Promise<User>;
  logout: () => void;
  updateUser: (user: AuthUser) => void;
}

const ALLOWED = /^[a-z0-9._%+-]+@(student\.)?uni-pr\.edu$/i;

export function isUniversityEmail(email: string): boolean {
  return ALLOWED.test(email.trim());
}

function withInitials(user: AuthUser): User {
  const parts = user.name.split(" ").filter(Boolean);
  const initials = ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || user.email[0].toUpperCase();
  return { ...user, initials };
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    if (!getToken()) {
      setReady(true);
      return;
    }
    api
      .me()
      .then(({ user }) => setUser(withInitials(user)))
      .catch(() => setToken(null))
      .finally(() => setReady(true));
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const login = useCallback(async (email: string, password: string) => {
    if (!isUniversityEmail(email)) {
      throw new Error(t("Qasja lejohet vetëm me email-in zyrtar (@student.uni-pr.edu ose @uni-pr.edu)."));
    }
    const res = await api.login(email.trim(), password);
    setToken(res.token);
    const next = withInitials(res.user);
    setUser(next);
    return next;
  }, []);

  const register = useCallback(async (data: { email: string; password: string; name: string; studentCode?: string }) => {
    if (!isUniversityEmail(data.email)) {
      throw new Error(t("Regjistrimi lejohet vetëm me email-in zyrtar (@student.uni-pr.edu ose @uni-pr.edu)."));
    }
    const res = await api.register({ ...data, email: data.email.trim() });
    setToken(res.token);
    const next = withInitials(res.user);
    setUser(next);
    return next;
  }, []);

  const updateUser = useCallback((next: AuthUser) => setUser(withInitials(next)), []);

  const value = useMemo(
    () => ({ user, ready, login, register, logout, updateUser }),
    [user, ready, login, register, logout, updateUser],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth duhet të përdoret brenda <AuthProvider>.");
  return ctx;
}

export function nameFromEmail(email: string): string {
  return (email.split("@")[0] ?? "")
    .split(/[._-]+/)
    .filter((p) => p && !/^\d+$/.test(p))
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())
    .join(" ");
}

export function homePathFor(role: Role): string {
  return role === "admin" ? "/admin" : "/orari";
}
