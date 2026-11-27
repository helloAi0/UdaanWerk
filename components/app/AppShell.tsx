"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Briefcase,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";
import {
  APP_NAV_ITEMS,
  APP_SHELL_CONTENT,
  type AppNavId,
} from "@/lib/app-content";
import { Button } from "@/components/ui/Button";
import { RouteFade } from "@/components/app/RouteFade";

interface AppShellProps {
  userEmail: string | null;
  displayName: string | null;
  signOutAction: () => Promise<void>;
  children: ReactNode;
}

function renderNavIcon(id: AppNavId, className = "h-5 w-5 shrink-0") {
  const props = { className, "aria-hidden": true as const };
  switch (id) {
    case "dashboard":
      return <LayoutDashboard {...props} />;
    case "profile":
      return <UserCheck {...props} />;
    case "generate":
      return <Sparkles {...props} />;
    case "applications":
      return <Briefcase {...props} />;
    case "settings":
      return <Settings {...props} />;
  }
}

export function AppShell({
  userEmail,
  displayName,
  signOutAction,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const [sheetOpen, setSheetOpen] = useState(false);

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!sheetOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const timer = window.setTimeout(() => {
      closeRef.current?.focus();
    }, 10);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSheetOpen(false);
        triggerRef.current?.focus();
        return;
      }

      if (e.key === "Tab" && sheetRef.current) {
        const focusables = sheetRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [sheetOpen]);

  const closeSheet = () => {
    setSheetOpen(false);
    triggerRef.current?.focus();
  };

  const accountLabel =
    displayName || userEmail || APP_SHELL_CONTENT.fallbackUserLabel;

  return (
    <div className="flex min-h-screen bg-surface-alt text-ink">
      <a
        href="#app-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:rounded-[12px] focus:bg-ink focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-surface"
      >
        {APP_SHELL_CONTENT.skipToContent}
      </a>

      {/* Desktop (>=1280px: 240px) & Tablet/Laptop (1024-1279px: 76px icon-rail) */}
      <aside
        aria-label={APP_SHELL_CONTENT.sidebarLabel}
        className="hidden shrink-0 flex-col border-r border-border bg-surface lg:flex lg:w-[76px] xl:w-[240px]"
      >
        <div className="flex h-16 items-center border-b border-border px-5 lg:justify-center xl:justify-start">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 font-[family-name:var(--font-display)] text-[18px] font-bold tracking-[-0.02em] text-ink"
          >
            <span className="lg:hidden xl:inline">
              {APP_SHELL_CONTENT.brandName}
            </span>
            <span className="hidden lg:inline xl:hidden" aria-hidden="true">
              UW
            </span>
            <span
              aria-hidden="true"
              className="mt-0.5 inline-block h-2 w-2 rounded-full bg-accent"
            />
          </Link>
        </div>

        <nav
          aria-label={APP_SHELL_CONTENT.sidebarLabel}
          className="flex-1 space-y-1.5 p-3"
        >
          {APP_NAV_ITEMS.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.id}
                href={item.href}
                title={item.label}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-[12px] px-3 py-2.5 text-sm font-medium transition-colors duration-150 lg:justify-center xl:justify-start ${
                  active
                    ? "bg-brand/10 font-semibold text-brand"
                    : "text-muted hover:bg-surface-alt hover:text-ink"
                }`}
              >
                {renderNavIcon(item.id)}
                <span className="lg:sr-only xl:not-sr-only">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-border bg-surface px-4 md:px-8">
          <div className="flex items-center gap-3">
            <button
              ref={triggerRef}
              type="button"
              aria-label={APP_SHELL_CONTENT.openMenuLabel}
              aria-expanded={sheetOpen}
              aria-controls="app-mobile-sheet"
              onClick={() => setSheetOpen(true)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] border border-border bg-surface text-ink lg:hidden"
            >
              <Menu aria-hidden="true" className="h-5 w-5" />
            </button>

            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 font-[family-name:var(--font-display)] text-[18px] font-bold tracking-[-0.02em] text-ink lg:hidden"
            >
              <span>{APP_SHELL_CONTENT.brandName}</span>
              <span
                aria-hidden="true"
                className="mt-0.5 inline-block h-2 w-2 rounded-full bg-accent"
              />
            </Link>
          </div>

          <div
            role="region"
            aria-label={APP_SHELL_CONTENT.userMenuLabel}
            className="flex items-center gap-3"
          >
            <span className="hidden max-w-[220px] truncate text-sm font-medium text-muted sm:inline">
              {accountLabel}
            </span>
            <form action={signOutAction}>
              <Button type="submit" variant="ghost" size="sm">
                <LogOut aria-hidden="true" className="h-4 w-4" />
                <span>{APP_SHELL_CONTENT.signOutLabel}</span>
              </Button>
            </form>
          </div>
        </header>

        <main
          id="app-main-content"
          className="mx-auto w-full max-w-[1120px] flex-1 px-4 py-8 md:px-8 md:py-10"
        >
          <RouteFade>{children}</RouteFade>
        </main>
      </div>

      {/* Mobile bottom sheet (<1024px) */}
      {sheetOpen && (
        <div className="fixed inset-0 z-[70] flex flex-col justify-end bg-ink/40 lg:hidden">
          <div
            ref={sheetRef}
            id="app-mobile-sheet"
            role="dialog"
            aria-modal="true"
            aria-label={APP_SHELL_CONTENT.mobileSheetLabel}
            className="rounded-t-[16px] border-t border-border bg-surface px-5 pt-5 pb-8 shadow-[var(--shadow-card)]"
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="text-sm font-semibold text-ink">
                {APP_SHELL_CONTENT.mobileSheetLabel}
              </span>
              <button
                ref={closeRef}
                type="button"
                aria-label={APP_SHELL_CONTENT.closeMenuLabel}
                onClick={closeSheet}
                className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] border border-border bg-surface text-ink"
              >
                <X aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>

            <nav
              aria-label={APP_SHELL_CONTENT.sidebarLabel}
              className="space-y-1.5"
            >
              {APP_NAV_ITEMS.map((item) => {
                const active =
                  pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setSheetOpen(false)}
                    className={`flex items-center gap-3 rounded-[12px] px-4 py-3 text-base font-medium transition-colors ${
                      active
                        ? "bg-brand/10 font-semibold text-brand"
                        : "text-ink hover:bg-surface-alt"
                    }`}
                  >
                    {renderNavIcon(item.id)}
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      )}
    </div>
  );
}
