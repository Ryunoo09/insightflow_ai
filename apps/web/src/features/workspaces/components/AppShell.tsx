import { useEffect, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { LayoutDashboard, LogOut, Menu, MessageSquare, Table2 } from "lucide-react";
import { Link, NavLink, Outlet, useMatch, useNavigate } from "react-router-dom";

import { Button } from "../../../components/ui";
import { cn } from "../../../lib/cn";
import { authApi } from "../../auth/api";
import { useAuthStore } from "../../auth/store";
import { WorkspaceSelector } from "./WorkspaceSelector";

/** Authenticated layout: sidebar (scope + nav), topbar, and an inset white sheet holding the page. */
export function AppShell() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const clear = useAuthStore((s) => s.clear);
  const match = useMatch("/app/:workspaceId/*");
  const activeId = match?.params.workspaceId ?? null;
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closeMenu();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  function closeMenu() {
    setMenuOpen(false);
    menuButtonRef.current?.focus();
  }

  async function onLogout() {
    try {
      await authApi.logout(false);
    } finally {
      clear();
      queryClient.clear();
      navigate("/login", { replace: true });
    }
  }

  const nav = activeId ? (
    <nav aria-label="Navigasi utama" className="flex flex-col gap-0.5">
      <SidebarLink
        to={`/app/${activeId}/overview`}
        icon={<LayoutDashboard size={16} strokeWidth={1.5} />}
        onNavigate={() => setMenuOpen(false)}
      >
        Ikhtisar
      </SidebarLink>
      <SidebarLink
        to={`/app/${activeId}/datasets`}
        icon={<Table2 size={16} strokeWidth={1.5} />}
        onNavigate={() => setMenuOpen(false)}
      >
        Dataset
      </SidebarLink>
      <SidebarLink
        to={`/app/${activeId}/analysis`}
        icon={<MessageSquare size={16} strokeWidth={1.5} />}
        onNavigate={() => setMenuOpen(false)}
      >
        Analisis
      </SidebarLink>
    </nav>
  ) : null;

  const sidebarBody = (
    <div className="flex h-full flex-col gap-6 p-4">
      <Link
        to="/app"
        className="flex items-center gap-2 text-base font-semibold text-chrome-text"
        onClick={() => setMenuOpen(false)}
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-[var(--radius-control)] bg-chrome-accent text-[13px] font-semibold text-chrome">
          IF
        </span>
        InsightFlow AI
      </Link>
      <WorkspaceSelector
        label={null}
        value={activeId}
        onChange={(ws) => {
          setMenuOpen(false);
          navigate(`/app/${ws.id}/overview`);
        }}
      />
      {nav}
      <div className="mt-auto flex flex-col gap-2 border-t border-chrome-border pt-4 text-sm">
        <span className="truncate text-chrome-muted">{user?.email}</span>
        <Button variant="ghost" className="justify-start text-chrome-muted hover:bg-chrome-raised hover:text-chrome-text" onClick={onLogout}>
          <LogOut size={16} strokeWidth={1.5} aria-hidden="true" />
          Keluar
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-chrome">
      <aside className="sticky top-0 hidden h-screen w-[var(--sidebar-width)] shrink-0 border-r border-chrome-border bg-chrome md:block">
        {sidebarBody}
      </aside>

      {menuOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div className="w-[min(18rem,85vw)] bg-chrome" role="dialog" aria-modal="true" aria-label="Menu">
            {sidebarBody}
          </div>
          <button type="button" className="flex-1 bg-black/40" aria-label="Tutup menu" onClick={closeMenu} />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[var(--topbar-height)] items-center gap-3 border-b border-chrome-border bg-chrome px-4 md:hidden">
          <button
            ref={menuButtonRef}
            type="button"
            aria-expanded={menuOpen}
            aria-label="Buka menu"
            onClick={() => setMenuOpen(true)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-chrome-border text-chrome-text"
          >
            <Menu size={16} strokeWidth={1.5} aria-hidden="true" />
          </button>
          <span className="text-sm font-semibold text-chrome-text">InsightFlow AI</span>
        </header>

        <main className="mb-[var(--sheet-inset)] mr-[var(--sheet-inset)] min-h-[calc(100vh-var(--sheet-inset))] flex-1 overflow-x-hidden rounded-[var(--radius-sheet)] border border-border bg-surface-raised p-[var(--pad)] max-md:mr-0 max-md:mb-0 max-md:rounded-none max-md:border-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function SidebarLink({
  to,
  icon,
  onNavigate,
  children,
}: {
  to: string;
  icon: ReactNode;
  onNavigate: () => void;
  children: string;
}) {
  return (
    <NavLink
      to={to}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          "flex h-[34px] items-center gap-2.5 rounded-md px-3 text-sm",
          isActive
            ? "bg-chrome-active font-medium text-chrome-text"
            : "text-chrome-muted hover:bg-chrome-raised hover:text-chrome-text",
        )
      }
    >
      <span className="flex w-4 shrink-0 items-center justify-center" aria-hidden="true">
        {icon}
      </span>
      {children}
    </NavLink>
  );
}
