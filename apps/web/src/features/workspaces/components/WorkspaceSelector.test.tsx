import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { WorkspaceSelector } from "./WorkspaceSelector";

const list = vi.hoisted(() => vi.fn());
vi.mock("../api", () => ({ workspacesApi: { list } }));

const workspaces = [
  { id: "ws-1", name: "Ruang Kerja Saya", slug: "ruang-kerja-saya", role: "owner" },
  { id: "ws-2", name: "Tim Data", slug: "tim-data", role: "member" },
];

function renderSelector() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <WorkspaceSelector label={null} value="ws-1" onChange={() => {}} />
    </QueryClientProvider>,
  );
}

async function openMenu() {
  const trigger = await screen.findByRole("button", { name: "Ruang kerja" });
  fireEvent.pointerDown(trigger, { button: 0, pointerType: "mouse" });
  fireEvent.click(trigger);
  return trigger;
}

describe("WorkspaceSelector", () => {
  beforeEach(() => {
    list.mockResolvedValue({ data: workspaces, meta: { total: workspaces.length } });
  });

  it("shows the active workspace on the trigger", async () => {
    renderSelector();
    const trigger = await screen.findByRole("button", { name: "Ruang kerja" });
    expect(trigger.textContent).toContain("Ruang Kerja Saya (owner)");
  });

  it("lists every workspace when opened", async () => {
    renderSelector();
    await openMenu();

    const items = await waitFor(() => screen.getAllByRole("menuitem"));
    expect(items.map((item) => item.textContent)).toEqual([
      "Ruang Kerja Saya (owner)",
      "Tim Data (member)",
    ]);
  });
});
