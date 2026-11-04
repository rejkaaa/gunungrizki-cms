"use client";

/**
 * HeaderClient — redesign header/navbar web publik BPR Gunung Rizki.
 *
 * PERUBAHAN: tampilan + interaksi saja. Kontrak props, sumber data (Header.tsx, nav.ts,
 * getPublishedPages) dan tautan TIDAK diubah. Desktop dan seluler merender dari `items` yang sama.
 *
 * Asumsi tipe di nav.ts (sesuaikan bila berbeda):
 *   type NavLink = { label: string; href: string; external?: boolean };
 *   type NavItem = { label: string; href?: string; external?: boolean; activePrefix?: string; children?: NavLink[] };
 */

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { NavItem, NavLink } from "./nav";
import styles from "./HeaderClient.module.css";

type Props = {
  items: NavItem[];
  logoWhite: ReactNode;
  logoColor: ReactNode;
};

const ChevronIcon = () => (
  <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={styles.chev}>
    <path d="m5 8 5 5 5-5" />
  </svg>
);

const ExternalIcon = () => (
  <svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={styles.ext}>
    <path d="M8 5h7v7M15 5 6 14" />
  </svg>
);

/** Tautan internal memakai next/link, eksternal memakai <a> baru-tab. */
function NavAnchor({
  link,
  className,
  current,
  children,
}: {
  link: NavLink;
  className: string;
  current?: boolean;
  children: ReactNode;
}) {
  const aria = current ? ({ "aria-current": "page" } as const) : {};
  if (link.external) {
    return (
      <a href={link.href} className={className} target="_blank" rel="noopener noreferrer" {...aria}>
        {children}
        <ExternalIcon />
      </a>
    );
  }
  return (
    <Link href={link.href} className={className} {...aria}>
      {children}
    </Link>
  );
}

export default function HeaderClient({ items, logoWhite, logoColor }: Props) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const baseId = useId();

  const [scrolled, setScrolled] = useState(false);
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  const headerRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const solid = !isHome || scrolled || mobileOpen;

  /* Status solid: di beranda setelah melewati (tinggi viewport - 72px), halaman lain selalu solid. */
  useEffect(() => {
    if (!isHome) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      setScrolled(window.scrollY > window.innerHeight - 72);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [isHome]);

  /* Panel tertutup tidak boleh bisa difokus (inert diset lewat properti agar aman di semua versi React). */
  useEffect(() => {
    if (panelRef.current) panelRef.current.inert = !mobileOpen;
  }, [mobileOpen]);

  /* Perubahan rute menutup panel dan submenu. */
  useEffect(() => {
    setOpenIndex(null);
    setMobileOpen(false);
  }, [pathname]);

  /* Escape menutup submenu dan menu seluler; klik di luar header menutup submenu. */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (openIndex !== null) {
        const btn = headerRef.current?.querySelector<HTMLElement>(`[data-trigger="${openIndex}"]`);
        setOpenIndex(null);
        btn?.focus();
      }
      if (mobileOpen) {
        setMobileOpen(false);
        toggleRef.current?.focus();
      }
    };
    const onPointer = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) setOpenIndex(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [openIndex, mobileOpen]);

  /* Kunci scroll saat panel seluler terbuka; tutup bila layar melebar ke desktop. */
  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const mq = window.matchMedia("(min-width: 861px)");
    const onChange = () => mq.matches && setMobileOpen(false);
    mq.addEventListener("change", onChange);
    return () => {
      document.documentElement.style.overflow = prev;
      mq.removeEventListener("change", onChange);
    };
  }, [mobileOpen]);

  const clearTimer = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  };
  const hoverOpen = useCallback((i: number, e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    clearTimer();
    setOpenIndex(i);
  }, []);
  const hoverClose = useCallback((i: number, e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    clearTimer();
    closeTimer.current = setTimeout(() => setOpenIndex((cur) => (cur === i ? null : cur)), 180);
  }, []);
  useEffect(() => clearTimer, []);

  const matches = (href?: string, prefix?: string) => {
    if (!href && !prefix) return false;
    if (prefix) return pathname === prefix || pathname.startsWith(prefix + "/");
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(href + "/");
  };
  const itemActive = (item: NavItem) =>
    item.children
      ? item.children.some((c) => matches(c.href)) || matches(item.href, item.activePrefix)
      : matches(item.href, item.activePrefix);

  return (
    <header
      ref={headerRef}
      className={`${styles.header} ${solid ? styles.solid : ""} ${mobileOpen ? styles.menuOpen : ""}`}
    >
      <div className={styles.bar}>
        <div className={styles.brand}>
          <span className={styles.logoWhite}>{logoWhite}</span>
          <span className={styles.logoColor}>{logoColor}</span>
        </div>

        <nav className={styles.nav} aria-label="Navigasi utama">
          <ul className={styles.list}>
            {items.map((item, i) => {
              const active = itemActive(item);
              if (item.children?.length) {
                const open = openIndex === i;
                const menuId = `${baseId}-menu-${i}`;
                return (
                  <li
                    key={item.label}
                    className={`${styles.item} ${open ? styles.open : ""}`}
                    onPointerEnter={(e) => hoverOpen(i, e)}
                    onPointerLeave={(e) => hoverClose(i, e)}
                    onBlur={(e) => {
                      if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpenIndex((cur) => (cur === i ? null : cur));
                    }}
                  >
                    <button
                      type="button"
                      className={styles.trigger}
                      data-trigger={i}
                      data-active={active || undefined}
                      aria-expanded={open}
                      aria-controls={menuId}
                      onClick={() => setOpenIndex(open ? null : i)}
                    >
                      {item.label}
                      <ChevronIcon />
                    </button>
                    <ul id={menuId} className={styles.menu}>
                      {item.children.map((child) => (
                        <li key={child.href}>
                          <NavAnchor
                            link={child}
                            className={styles.menuLink}
                            current={matches(child.href)}
                          >
                            {child.label}
                          </NavAnchor>
                        </li>
                      ))}
                    </ul>
                  </li>
                );
              }
              if (!item.href) {
                return (
                  <li key={item.label} className={styles.item}>
                    <span className={`${styles.link} ${styles.groupLabel}`} aria-disabled="true">
                      {item.label}
                    </span>
                  </li>
                );
              }
              return (
                <li key={item.label} className={styles.item}>
                  <NavAnchor
                    link={{ label: item.label, href: item.href, external: item.external }}
                    className={styles.link}
                    current={active}
                  >
                    {item.label}
                  </NavAnchor>
                </li>
              );
            })}
          </ul>
        </nav>

        <button
          ref={toggleRef}
          type="button"
          className={styles.burger}
          aria-label={mobileOpen ? "Tutup menu" : "Buka menu"}
          aria-expanded={mobileOpen}
          aria-controls={`${baseId}-mobile`}
          onClick={() => {
            setOpenIndex(null);
            setMobileOpen((v) => !v);
          }}
        >
          <span aria-hidden="true" />
          <span aria-hidden="true" />
        </button>
      </div>

      {/* Panel seluler: dirender dari `items` yang sama, tanpa akordeon. */}
      <div
        ref={panelRef}
        id={`${baseId}-mobile`}
        className={styles.panel}
        aria-hidden={!mobileOpen}
      >
        <nav aria-label="Navigasi seluler">
          <ul className={styles.mList}>
            {items.map((item, i) => (
              <li key={item.label} className={styles.mItem} style={{ ["--i" as string]: i }}>
                {item.children?.length ? (
                  <>
                    <p className={styles.mGroup}>{item.label}</p>
                    <ul className={styles.mSub}>
                      {item.children.map((child) => (
                        <li key={child.href}>
                          <NavAnchor link={child} className={styles.mSubLink} current={matches(child.href)}>
                            {child.label}
                          </NavAnchor>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : item.href ? (
                  <NavAnchor
                    link={{ label: item.label, href: item.href, external: item.external }}
                    className={styles.mLink}
                    current={itemActive(item)}
                  >
                    {item.label}
                  </NavAnchor>
                ) : (
                  <p className={styles.mGroup} aria-disabled="true">{item.label}</p>
                )}
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
