"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { List, X, WhatsappLogo, ArrowRight } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { ScrollProgress } from "@/components/public/motion";
import { company, whatsappUrl } from "@/lib/company";

const navLinks = [
  { href: "/#products", label: "Products" },
  { href: "/#container", label: "Shipping" },
  { href: "/#quality", label: "Quality" },
  { href: "/#ordering", label: "How to order" },
  { href: "/gallery", label: "Gallery" },
  { href: "/insights", label: "Articles" },
  { href: "/#company", label: "Company" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      {/* Utility bar: who we are, in export terms */}
      <div className="hidden bg-[#1d1b19] text-[13px] text-[#f5f4f0]/75 md:block">
        <div className="mx-auto flex h-9 max-w-[1240px] items-center justify-between gap-6 px-5 sm:px-8">
          <p className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#e2661f] opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#e2661f]" />
            </span>
            Exporting from Tanjung Emas, Semarang (IDSRG)
          </p>
          <div className="flex items-center gap-5">
            <span>NIB {company.nib}</span>
            <a
              href={whatsappUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-[#f5f4f0] transition hover:text-white"
            >
              <WhatsappLogo size={15} weight="fill" />
              {company.whatsappLabel}
            </a>
          </div>
        </div>
      </div>

      <header
        className={`sticky top-0 z-50 border-b transition-[background-color,box-shadow,border-color] duration-300 ${
          scrolled || open
            ? "border-[#dedad3] bg-white/90 shadow-[0_8px_24px_-18px_rgba(29,27,25,0.35)] backdrop-blur-md"
            : "border-transparent bg-[#f5f4f0]"
        }`}
      >
        <div className="mx-auto flex h-[68px] max-w-[1240px] items-center justify-between gap-6 px-5 sm:px-8">
          <Link href="/" className="flex shrink-0 items-center gap-3" onClick={() => setOpen(false)}>
            <Image src="/images/logo-mark.png" alt="" width={24} height={32} className="h-8 w-auto" priority />
            <span className="leading-tight">
              <span className="block text-[16px] font-bold tracking-[-0.01em] text-[#1d1b19]">Bumi Charcoal</span>
              <span className="block text-[11px] text-[#6b655d]">PT Bumi Perkasa Nanjaya</span>
            </span>
          </Link>

          <nav className="hidden items-center xl:flex" aria-label="Main">
            {navLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="group relative whitespace-nowrap px-3 py-2 text-[14px] font-medium text-[#4a4540] transition hover:text-[#1d1b19]"
              >
                {l.label}
                <span className="absolute inset-x-3 -bottom-0.5 h-[2px] origin-left scale-x-0 bg-[#e2661f] transition-transform duration-300 group-hover:scale-x-100" />
              </Link>
            ))}
          </nav>

          <div className="hidden items-center gap-2 sm:flex">
            <Link href="/login" className="s-btn s-btn-ghost">
              Track order
            </Link>
            <Link href="/#rfq" className="s-btn s-btn-primary group">
              Request a quote
              <ArrowRight size={15} weight="bold" className="transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setOpen(!open)}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-[#1d1b19] transition hover:bg-[#ebe8e2] xl:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X size={22} /> : <List size={22} />}
          </button>
        </div>
        <ScrollProgress />

        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="overflow-hidden border-t border-[#dedad3] bg-white xl:hidden"
            >
              <nav className="flex flex-col px-5 pt-3" aria-label="Main">
                {navLinks.map((l, i) => (
                  <motion.span key={l.href} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.04 * i }}>
                    <Link
                      href={l.href}
                      onClick={() => setOpen(false)}
                      className="block rounded-lg px-3 py-3 text-[16px] font-medium text-[#1d1b19] transition hover:bg-[#f5f4f0]"
                    >
                      {l.label}
                    </Link>
                  </motion.span>
                ))}
              </nav>
              <div className="grid grid-cols-2 gap-2 px-5 pt-3 pb-6">
                <Link href="/login" onClick={() => setOpen(false)} className="s-btn s-btn-outline">
                  Track order
                </Link>
                <Link href="/#rfq" onClick={() => setOpen(false)} className="s-btn s-btn-primary">
                  Request a quote
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </>
  );
}
