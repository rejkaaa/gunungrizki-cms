import { createContext, useContext, useEffect, useState } from "react";
import {
  api,
  clearLegacyAuthTokens,
  refreshAccessToken,
  setAccessToken,
} from "@/lib/api";

type User = {
  id: string;
  name: string;
  username: string;
  email: string;
  role: "ADMIN" | "EDITOR";
};

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  updateProfile: (patch: Pick<User, "name" | "username">) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let aktif = true;
    clearLegacyAuthTokens();

    refreshAccessToken()
      .then(() => api.get<User>("/auth/me"))
      .then((res) => {
        if (aktif) setUser(res.data);
      })
      .catch(() => setAccessToken(null))
      .finally(() => {
        if (aktif) setLoading(false);
      });

    return () => {
      aktif = false;
    };
  }, []);

  async function login(username: string, password: string) {
    const res = await api.post<{ accessToken: string; user: User }>(
      "/auth/login",
      { username, password },
    );
    clearLegacyAuthTokens();
    setAccessToken(res.data.accessToken);
    setUser(res.data.user);
  }

  function logout() {
    void api.post("/auth/logout").catch(() => undefined);
    setAccessToken(null);
    clearLegacyAuthTokens();
    setUser(null);
  }

  function updateProfile(patch: Pick<User, "name" | "username">) {
    setUser((current) => current ? { ...current, ...patch } : current);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth harus dipakai di dalam AuthProvider");
  }

  return context;
}
