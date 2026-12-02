import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

import { useAuthStore } from "./store";

/**
 * Logs the user out at the server-set session expiry. The server remains the
 * authority: this only makes the 1-hour cap visible without waiting for a 401.
 */
export function useSessionExpiry() {
  const sessionExpiresAt = useAuthStore((s) => s.sessionExpiresAt);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  useEffect(() => {
    const expiresAt = sessionExpiresAt;
    if (!expiresAt) return;

    const logoutIfExpired = () => {
      if (Date.now() < expiresAt) return;
      useAuthStore.getState().clear();
      queryClient.clear();
      navigate("/login", { replace: true });
    };

    logoutIfExpired();
    const timer = window.setTimeout(logoutIfExpired, expiresAt - Date.now());
    window.addEventListener("visibilitychange", logoutIfExpired);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("visibilitychange", logoutIfExpired);
    };
  }, [sessionExpiresAt, navigate, queryClient]);
}
