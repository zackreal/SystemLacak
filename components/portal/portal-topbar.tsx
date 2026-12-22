"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { SignOut, Bell, Check } from "@phosphor-icons/react";
import { formatDateTime } from "@/lib/format";

interface NotificationItem {
  id: string;
  orderId: string | null;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

interface PortalTopbarProps {
  role: "client" | "admin" | "owner";
  userName: string;
  companyName?: string;
  roleBadgeText: string;
}

export function PortalTopbar({ userName, companyName, roleBadgeText }: PortalTopbarProps) {
  const [isBellOpen, setIsBellOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const loadNotifications = async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setNotifications(Array.isArray(data.notifications) ? data.notifications : []);
      setUnreadCount(typeof data.unreadCount === "number" ? data.unreadCount : 0);
    } catch {
      // Silently ignore background notification polling failures
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsBellOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handleToggleBell = () => {
    const nextState = !isBellOpen;
    setIsBellOpen(nextState);
    if (nextState) {
      loadNotifications();
    }
  };

  const handleMarkRead = async (notificationId: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? { ...n, isRead: true } : n))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notificationId }),
    });
  };

  const handleMarkAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
  };

  const initials = userName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

  return (
    <header className="sticky top-0 z-40 border-b border-black bg-[#1d1b19] text-white shadow-[0_8px_24px_-16px_rgba(0,0,0,0.5)]">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/" className="flex shrink-0 items-center gap-2.5" title="Bumi Charcoal website">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white">
              <Image src="/images/logo-mark.png" alt="" width={18} height={24} className="h-6 w-auto" />
            </span>
            <span className="hidden text-[15px] font-bold text-white sm:inline">Bumi Charcoal</span>
          </Link>
          <span className="hidden text-white/30 sm:inline">/</span>
          <span className="flex items-center gap-2 truncate text-[15px] text-white/75">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-ember)]" />
            {roleBadgeText}
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={handleToggleBell}
              className="relative flex h-10 w-10 items-center justify-center rounded-lg text-white/70 transition hover:bg-white/10 hover:text-white"
              aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
              aria-expanded={isBellOpen}
            >
              <Bell size={20} weight={unreadCount > 0 ? "fill" : "regular"} />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[var(--color-clay)] px-1 text-[11px] font-semibold text-white ring-2 ring-[#1d1b19]">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {isBellOpen && (
              <div className="absolute right-0 z-50 mt-2 w-[22rem] text-[var(--color-tx)] max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl bg-[var(--color-card)] shadow-[0_16px_48px_-12px_rgba(43,40,37,0.25)] ring-1 ring-[var(--color-rule)]">
                <div className="flex items-center justify-between px-4 pt-4 pb-2">
                  <p className="text-[15px] font-semibold">Notifications</p>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="rounded-lg px-2 py-1 text-sm font-medium text-[var(--color-dye)] transition hover:bg-[var(--color-dye-tint)]"
                    >
                      Mark all as read
                    </button>
                  )}
                </div>

                <div className="max-h-96 overflow-y-auto px-2 pb-2">
                  {notifications.length > 0 ? (
                    notifications.map((item) => (
                      <div
                        key={item.id}
                        className={`group flex gap-3 rounded-xl px-2.5 py-3 ${item.isRead ? "" : "bg-[var(--color-dye-tint)]/60"}`}
                      >
                        <span
                          className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${item.isRead ? "bg-transparent" : "bg-[var(--color-dye)]"}`}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-[var(--color-tx)]">{item.title}</p>
                          <p className="mt-0.5 text-sm leading-snug text-[var(--color-tx-soft)]">{item.message}</p>
                          <p className="mt-1 text-xs text-[var(--color-tx-faint)]">{formatDateTime(item.createdAt)}</p>
                        </div>
                        {!item.isRead && (
                          <button
                            type="button"
                            onClick={() => handleMarkRead(item.id)}
                            className="h-7 w-7 shrink-0 rounded-full text-[var(--color-tx-soft)] transition hover:bg-[var(--color-card)] hover:text-[var(--color-tx)]"
                            aria-label="Mark as read"
                            title="Mark as read"
                          >
                            <Check size={14} weight="bold" className="mx-auto" />
                          </button>
                        )}
                      </div>
                    ))
                  ) : (
                    <p className="px-3 py-10 text-center text-sm text-[var(--color-tx-soft)]">You&apos;re all caught up.</p>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5 pl-1">
            <span
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#c49a69] text-sm font-bold text-[#1d1b19]"
              aria-hidden="true"
            >
              {initials || "?"}
            </span>
            <div className="hidden leading-tight md:block">
              <p className="text-sm font-medium text-white">{userName}</p>
              {companyName && <p className="max-w-[200px] truncate text-xs text-white/55">{companyName}</p>}
            </div>
          </div>

          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="p-btn p-btn-sm ml-1 text-white/75 hover:bg-white/10 hover:text-white"
            aria-label="Sign out"
          >
            <SignOut size={16} />
            <span className="hidden md:inline">Sign out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
