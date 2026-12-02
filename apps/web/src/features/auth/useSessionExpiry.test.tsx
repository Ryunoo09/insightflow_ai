import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useAuthStore } from "./store";
import { useSessionExpiry } from "./useSessionExpiry";

function Probe() {
  useSessionExpiry();
  return <p>aplikasi</p>;
}

describe("useSessionExpiry", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useAuthStore.getState().clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("clears the session and redirects at the server expiry", () => {
    const queryClient = new QueryClient();
    useAuthStore
      .getState()
      .setSession("token", { id: "u", email: "a@b.c", full_name: "A", email_verified: true }, Date.now() + 60_000);

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={["/app"]}>
          <Routes>
            <Route path="/app" element={<Probe />} />
            <Route path="/login" element={<p>halaman masuk</p>} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(screen.getByText("aplikasi")).toBeTruthy();
    act(() => vi.advanceTimersByTime(60_001));

    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(screen.getByText("halaman masuk")).toBeTruthy();
  });
});
