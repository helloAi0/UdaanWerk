"use client";

import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { motion, useReducedMotion, useScroll, useSpring } from "motion/react";
import { NAV_CONTENT } from "@/lib/content";
import { Button } from "@/components/ui/Button";

export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const prefersReduced = useReducedMotion();

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const drawerRef = useRef<HTMLDivElement | null>(null);

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 280,
    damping: 32,
    restDelta: 0.001,
  });

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      closeRef.current?.focus();
    }, 10);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        triggerRef.current?.focus();
        return;
      }

      if (e.key === "Tab" && drawerRef.current) {
        const focusables = drawerRef.current.querySelectorAll<HTMLElement>(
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

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  const closeMenu = () => {
    setMenuOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <>
      <motion.div
        aria-hidden="true"
        className="fixed top-0 right-0 left-0 z-[60] h-[2px] origin-left bg-accent"
        style={{ scaleX: prefersReduced ? scrollYProgress : smoothProgress }}
      />

      <header
        className={`sticky top-0 z-50 h-[72px] w-full bg-[rgba(255,255,255,0.72)] backdrop-blur-[12px] transition-colors duration-150 ${
          scrolled ? "border-b border-border" : "border-b border-transparent"
        }`}
      >
        <div className="mx-auto flex h-full max-w-[1200px] items-center justify-between px-6 md:px-10">
          <a
            href="#hero"
            aria-label={NAV_CONTENT.brandAriaLabel}
            className="inline-flex items-center gap-1.5 font-[family-name:var(--font-display)] text-[20px] font-bold tracking-[-0.02em] text-ink"
          >
            <span>{NAV_CONTENT.brandName}</span>
            <span
              aria-hidden="true"
              className="mt-1 inline-block h-2 w-2 rounded-full bg-accent"
            />
          </a>

          <nav
            aria-label={NAV_CONTENT.primaryNavLabel}
            className="hidden items-center gap-8 md:flex"
          >
            {NAV_CONTENT.links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-muted transition-colors duration-150 delay-[40ms] hover:text-ink"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <Button href={NAV_CONTENT.signIn.href} variant="ghost" size="sm">
              {NAV_CONTENT.signIn.label}
            </Button>
            <Button
              href={NAV_CONTENT.primaryCta.href}
              variant="primary"
              size="sm"
            >
              {NAV_CONTENT.primaryCta.label}
            </Button>
          </div>

          <button
            ref={triggerRef}
            type="button"
            aria-label={NAV_CONTENT.mobileMenuOpenLabel}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-sheet"
            onClick={() => setMenuOpen(true)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] border border-border bg-surface text-ink md:hidden"
          >
            <Menu aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>
      </header>

      {menuOpen && (
        <div
          ref={drawerRef}
          id="mobile-nav-sheet"
          role="dialog"
          aria-modal="true"
          aria-label={NAV_CONTENT.mobileDrawerLabel}
          className="fixed inset-0 z-[70] flex flex-col bg-surface px-6 py-5 md:hidden"
        >
          <div className="flex h-[56px] items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-[family-name:var(--font-display)] text-[20px] font-bold tracking-[-0.02em] text-ink">
              {NAV_CONTENT.brandName}
              <span
                aria-hidden="true"
                className="mt-1 inline-block h-2 w-2 rounded-full bg-accent"
              />
            </span>
            <button
              ref={closeRef}
              type="button"
              aria-label={NAV_CONTENT.mobileMenuCloseLabel}
              onClick={closeMenu}
              className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] border border-border bg-surface text-ink"
            >
              <X aria-hidden="true" className="h-5 w-5" />
            </button>
          </div>

          <nav
            aria-label={NAV_CONTENT.mobileLinksLabel}
            className="mt-8 flex flex-1 flex-col gap-2"
          >
            {NAV_CONTENT.links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-[12px] px-4 py-3.5 text-lg font-semibold text-ink transition-colors hover:bg-surface-alt"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex flex-col gap-3 border-t border-border pt-6 pb-4">
            <Button
              href={NAV_CONTENT.signIn.href}
              variant="outline"
              size="lg"
              onClick={() => setMenuOpen(false)}
              className="w-full"
            >
              {NAV_CONTENT.signIn.label}
            </Button>
            <Button
              href={NAV_CONTENT.primaryCta.href}
              variant="primary"
              size="lg"
              onClick={() => setMenuOpen(false)}
              className="w-full"
            >
              {NAV_CONTENT.primaryCta.label}
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
