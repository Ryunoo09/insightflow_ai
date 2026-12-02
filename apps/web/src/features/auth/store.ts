import { create } from "zustand";

export type AuthUser = {
  id: string;
  email: string;
  full_name: string;
  email_verified: boolean;
  auth_methods?: string[];
};

type AuthState = {
  /** Access token lives only in memory: never localStorage or sessionStorage. */
  accessToken: string | null;
  /** Absolute session expiry from the server, epoch milliseconds. */
  sessionExpiresAt: number | null;
  user: AuthUser | null;
  setSession: (accessToken: string, user: AuthUser, sessionExpiresAt: number) => void;
  setAccessToken: (accessToken: string, sessionExpiresAt: number) => void;
  setUser: (user: AuthUser) => void;
  clear: () => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  sessionExpiresAt: null,
  user: null,
  setSession: (accessToken, user, sessionExpiresAt) => set({ accessToken, user, sessionExpiresAt }),
  setAccessToken: (accessToken, sessionExpiresAt) => set({ accessToken, sessionExpiresAt }),
  setUser: (user) => set({ user }),
  clear: () => set({ accessToken: null, sessionExpiresAt: null, user: null }),
}));