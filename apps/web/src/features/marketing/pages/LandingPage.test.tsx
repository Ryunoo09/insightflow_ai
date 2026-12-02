import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { refreshSession } from "../../../lib/api";
import { useAuthStore } from "../../auth/store";
import { LandingPage } from "./LandingPage";

vi.mock("../../../lib/api", () => ({ refreshSession: vi.fn() }));

const mockedRefresh = vi.mocked(refreshSession);

function renderLanding() {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/app" element={<p>Halaman aplikasi</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("LandingPage", () => {
  beforeEach(() => {
    useAuthStore.getState().clear();
    mockedRefresh.mockReset();
    document.cookie = "if_session=1; path=/";
  });

  afterEach(() => {
    cleanup();
    document.cookie = "if_session=; path=/; max-age=0";
  });

  it("skips the session probe when the hint cookie is absent", async () => {
    document.cookie = "if_session=; path=/; max-age=0";
    renderLanding();

    expect(screen.getByRole("heading", { level: 1 })).toBeTruthy();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(mockedRefresh).not.toHaveBeenCalled();
  });

  it("renders one h1 and the two auth destinations", async () => {
    mockedRefresh.mockResolvedValue(false);
    renderLanding();

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Coba Gratis" }).getAttribute("href")).toBe("/register");
    expect(screen.getAllByRole("link", { name: "Masuk" })[0]?.getAttribute("href")).toBe("/login");
    await waitFor(() => expect(mockedRefresh).toHaveBeenCalled());
  });

  it("keeps the landing visible when there is no session", async () => {
    mockedRefresh.mockResolvedValue(false);
    renderLanding();

    await waitFor(() => expect(mockedRefresh).toHaveBeenCalled());
    expect(screen.queryByText("Halaman aplikasi")).toBeNull();
  });

  it("redirects to the app when a session can be refreshed", async () => {
    mockedRefresh.mockResolvedValue(true);
    renderLanding();

    expect(await screen.findByText("Halaman aplikasi")).toBeTruthy();
  });
});
