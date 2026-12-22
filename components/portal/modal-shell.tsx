"use client";

import { useEffect, useRef } from "react";
import { X } from "@phosphor-icons/react";

interface ModalShellProps {
  title: string;
  subtitle?: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
  /** Sticky footer, usually the Cancel / primary buttons */
  footer?: React.ReactNode;
  width?: "md" | "lg";
  /** Wrap body + footer in a form so the footer's submit button works */
  onSubmit?: (e: React.FormEvent) => void;
}

/** Shared frame for every portal dialog: soft overlay, rounded sheet, Esc to close. */
export function ModalShell({ title, subtitle, onClose, children, footer, width = "lg", onSubmit }: ModalShellProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  // Runs once on open: parents pass a new onClose every render, so read it through a ref.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.querySelector<HTMLElement>("input, select, textarea")?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  const inner = (
    <>
      <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-2 sm:px-8 sm:pt-7">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold">{title}</h2>
          {subtitle && <div className="mt-1 text-sm text-[var(--color-tx-soft)]">{subtitle}</div>}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--color-tx-soft)] transition hover:bg-[var(--color-sunk)] hover:text-[var(--color-tx)]"
          aria-label="Close"
        >
          <X size={18} />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-6 pt-3 pb-6 sm:px-8">{children}</div>
      {footer && (
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--color-rule)] px-6 py-4 sm:px-8">{footer}</div>
      )}
    </>
  );

  return (
    <div
      className="portal fixed inset-0 z-[55] flex items-end justify-center bg-[#2b2825]/35 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-[var(--color-card)] shadow-[0_24px_64px_-16px_rgba(43,40,37,0.35)] sm:rounded-2xl ${
          width === "md" ? "sm:max-w-lg" : "sm:max-w-2xl"
        }`}
      >
        {onSubmit ? (
          <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
            {inner}
          </form>
        ) : (
          inner
        )}
      </div>
    </div>
  );
}

export function FormError({ children }: { children: React.ReactNode }) {
  return (
    <div role="alert" className="mb-4 rounded-xl bg-[var(--color-clay-tint)] px-4 py-3 text-sm text-[var(--color-clay)]">
      {children}
    </div>
  );
}
