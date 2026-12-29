"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import type { NavItem, NavLink } from "./nav";
import { lockSmoothScroll } from "@/lib/smooth-scroll";
import styles from "./HeaderClient.module.css";

type Props = {
  items: NavItem[];
  logoWhite: ReactNode;
  logoColor: ReactNode;
};

/** Mulai 861px memakai navigasi desktop; sampai 860px memakai panel seluler. */
const DESKTOP_MQ = "(min-width: 1041px)";
/** Jeda sebelum dropdown tertutup saat pointer keluar. */
const CLOSE_DELAY = 140;
/** Header berubah solid ketika scrollY melewati tinggi viewport dikurangi nilai ini. */
const HERO_OFFSET = 72;

const cx = (...c: Array<string | false | null | undefined>) =>
  c.filter(Boolean).join(" ");

/* ------------------------------------------------------------------ */
/* Status rute aktif                                                   */
/* ------------------------------------------------------------------ */

function cleanPath(p: string) {
  const base = p.split(/[?#]/)[0] || "/";
  return base.length > 1 && base.endsWith("/") ? base.slice(0, -1) : base;
}

function pathMatches(pathname: string, target: string) {
  const t = cleanPath(target);
  if (t === "/") return pathname === "/";
  return pathname === t || pathname.startsWith(t + "/");
}

function isLinkActive(pathname: string, link: { href?: string; external?: boolean }) {
  if (!link.href || link.external) return false;
  return pathMatches(pathname, link.href);
}

function isItemActive(pathname: string, item: NavItem) {
  if (item.activePrefix && pathMatches(pathname, item.activePrefix)) return true;
  if (isLinkActive(pathname, item)) return true;
  return (item.children ?? []).some((c) => isLinkActive(pathname, c));
}

/* ------------------------------------------------------------------ */
/* Ikon                                                                */
/* ------------------------------------------------------------------ */

function ChevronIcon() {
  return (
    <svg className={styles.chevron} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ExternalIcon() {
  return (
    <svg className={styles.ext} width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M4.5 9.5 9.5 4.5M5 4.5h4.5V9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Tautan: next/link untuk internal, <a> tab baru untuk eksternal      */
/* ------------------------------------------------------------------ */

function NavAnchor({
  link,
  active,
  className,
  onNavigate,
  children,
}: {
  link: NavLink;
  active: boolean;
  className: string;
  onNavigate?: () => void;
  children?: ReactNode;
}) {
  const current = active ? ("page" as const) : undefined;
  if (link.external) {
    return (
      <a
        href={link.href}
        className={className}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onNavigate}
      >
        <span>{link.label}</span>
        <ExternalIcon />
        {children}
      </a>
    );
  }
  return (
    <Link href={link.href} className={className} aria-current={current} onClick={onNavigate}>
      <span>{link.label}</span>
      {children}
    </Link>
  );
}

/* ------------------------------------------------------------------ */
/* Komponen utama                                                      */
/* ------------------------------------------------------------------ */

export default function HeaderClient({ items, logoWhite, logoColor }: Props) {
  const pathname = usePathname() ?? "/";
  const isHome = pathname === "/";
  const uid = useId().replace(/:/g, "");
  const panelId = `${uid}-panel`;

  const [scrolled, setScrolled] = useState(false);
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  /* Grup panel seluler yang sedang disembunyikan (indeks item). Semua terbuka secara awal. */
  const [hiddenGroups, setHiddenGroups] = useState<ReadonlySet<number>>(() => new Set());

  const headerRef = useRef<HTMLElement>(null);
  const burgerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const navRef = useRef<HTMLElement>(null);
  const indRef = useRef<HTMLSpanElement>(null);

  /* Penanda hover geser: satu "pil" yang berpindah mengikuti tautan yang disorot. */
  const moveIndicator = useCallback((target: EventTarget | null) => {
    const nav = navRef.current;
    const ind = indRef.current;
    if (!nav || !ind || !(target instanceof Element)) return;
    const item = target.closest("li[data-nav-item]");
    const link = item?.firstElementChild;
    if (!(link instanceof HTMLElement) || link.dataset.navPlain !== undefined) return;
    const navBox = nav.getBoundingClientRect();
    const box = link.getBoundingClientRect();
    ind.style.setProperty("--x", `${box.left - navBox.left}px`);
    ind.style.setProperty("--w", `${box.width}px`);
    nav.dataset.hover = "true";
  }, []);
  const hideIndicator = useCallback(() => {
    if (navRef.current) delete navRef.current.dataset.hover;
  }, []);

  const solid = !isHome || scrolled || mobileOpen;

  const clearCloseTimer = useCallback(() => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = undefined;
    }
  }, []);

  const closeMenus = useCallback(() => {
    clearCloseTimer();
    setOpenIdx(null);
  }, [clearCloseTimer]);

  const closeAll = useCallback(() => {
    closeMenus();
    setMobileOpen(false);
  }, [closeMenus]);

  /* Transparan di atas hero homepage, solid setelah melewati hero. */
  useEffect(() => {
    if (!isHome) {
      return;
    }
    let raf = 0;
    const update = () => {
      raf = 0;
      setScrolled(window.scrollY > window.innerHeight - HERO_OFFSET);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [isHome]);

  /* Rute berubah → tutup dropdown dan panel seluler. */
  useEffect(() => {
    const frame = window.requestAnimationFrame(closeAll);
    return () => window.cancelAnimationFrame(frame);
  }, [pathname, closeAll]);

  /* Klik di luar header menutup dropdown. */
  useEffect(() => {
    if (openIdx === null) return;
    const onDown = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        closeMenus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [openIdx, closeMenus]);

  /* Escape: tutup dropdown/panel dan kembalikan fokus ke pemicunya. */
  useEffect(() => {
    if (openIdx === null && !mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (mobileOpen) {
        setMobileOpen(false);
        burgerRef.current?.focus();
      } else if (openIdx !== null) {
        const trigger = triggerRefs.current[openIdx];
        closeMenus();
        trigger?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [openIdx, mobileOpen, closeMenus]);

  /* Panel seluler: kunci scroll, tutup saat viewport melebar ke desktop. */
  useEffect(() => {
    if (!mobileOpen) return;
    const root = document.documentElement;
    const prev = root.style.overflow;
    const unlockScroll = lockSmoothScroll();
    root.style.overflow = "hidden";
    const mq = window.matchMedia(DESKTOP_MQ);
    const onChange = (e: MediaQueryListEvent) => {
      if (e.matches) setMobileOpen(false);
    };
    mq.addEventListener("change", onChange);
    return () => {
      root.style.overflow = prev;
      unlockScroll();
      mq.removeEventListener("change", onChange);
    };
  }, [mobileOpen]);

  /* Panel tertutup tidak boleh bisa difokus. */
  useEffect(() => {
    const el = panelRef.current as (HTMLDivElement & { inert: boolean }) | null;
    if (el) el.inert = !mobileOpen;
  }, [mobileOpen]);

  useEffect(() => clearCloseTimer, [clearCloseTimer]);

  const toggleGroup = (i: number) =>
    setHiddenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  const toggleMobile = () => {
    closeMenus();
    setMobileOpen((v) => !v);
  };

  /* Daftar anak sebuah item. Jika grup juga punya href, halamannya jadi tautan pertama. */
  const linksOf = (item: NavItem): NavLink[] => {
    const kids = item.children ?? [];
    if (!kids.length) return [];
    return item.href
      ? [{ label: item.label, href: item.href, external: item.external }, ...kids]
      : kids;
  };

  return (
    <header
      ref={headerRef}
      className={cx(styles.header, solid && styles.solid, mobileOpen && styles.mobileOpen)}
    >
      <div className={styles.bar}>
        {/* Logo: dua kotak ukuran sama (210 × 35) agar navbar tidak bergeser. */}
        <div className={styles.brand}>
          <span
            className={cx(styles.logo, styles.logoWhite)}
            onClick={closeAll}
          >
            {logoWhite}
          </span>
          <span
            className={cx(styles.logo, styles.logoColor)}
            onClick={closeAll}
          >
            {logoColor}
          </span>
        </div>

        {/* ---------- Desktop ---------- */}
        <nav
          ref={navRef}
          className={styles.desktopNav}
          aria-label="Navigasi utama"
          onPointerLeave={hideIndicator}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) hideIndicator();
          }}
        >
          <span ref={indRef} className={styles.ind} aria-hidden="true" />
          <ul
            className={styles.list}
            onPointerOver={(e) => moveIndicator(e.target)}
            onFocus={(e) => moveIndicator(e.target)}
          >
            {items.map((item, i) => {
              const links = linksOf(item);
              const active = isItemActive(pathname, item);
              const open = openIdx === i;
              const menuId = `${uid}-menu-${i}`;

              if (links.length) {
                return (
                  <li
                    key={`${item.label}-${i}`}
                    data-nav-item=""
                    className={cx(styles.item, open && styles.itemOpen)}
                    onPointerEnter={(e) => {
                      if (e.pointerType !== "mouse") return;
                      clearCloseTimer();
                      setOpenIdx(i);
                    }}
                    onPointerLeave={(e) => {
                      if (e.pointerType !== "mouse") return;
                      clearCloseTimer();
                      closeTimer.current = setTimeout(() => setOpenIdx(null), CLOSE_DELAY);
                    }}
                    onBlur={(e) => {
                      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                        setOpenIdx((cur) => (cur === i ? null : cur));
                      }
                    }}
                  >
                    <button
                      type="button"
                      ref={(el) => {
                        triggerRefs.current[i] = el;
                      }}
                      className={cx(styles.link, styles.trigger, active && styles.active)}
                      aria-expanded={open}
                      aria-controls={menuId}
                      aria-haspopup="true"
                      onClick={() => {
                        clearCloseTimer();
                        setOpenIdx(i);
                      }}
                    >
                      <span>{item.label}</span>
                      <ChevronIcon />
                    </button>
                    <ul id={menuId} className={styles.menu}>
                      {links.map((l) => (
                        <li key={`${l.href}-${l.label}`}>
                          <NavAnchor
                            link={l}
                            active={isLinkActive(pathname, l)}
                            className={styles.menuLink}
                            onNavigate={closeMenus}
                          />
                        </li>
                      ))}
                    </ul>
                  </li>
                );
              }

              return (
                <li key={`${item.label}-${i}`} data-nav-item="" className={styles.item}>
                  {item.href ? (
                    <NavAnchor
                      link={{ label: item.label, href: item.href, external: item.external }}
                      active={active}
                      className={cx(styles.link, active && styles.active)}
                      onNavigate={closeAll}
                    />
                  ) : (
                    <span data-nav-plain="" className={cx(styles.link, styles.plain)}>
                      {item.label}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        {/* ---------- Tombol hamburger ---------- */}
        <button
          type="button"
          ref={burgerRef}
          className={styles.burger}
          aria-label={mobileOpen ? "Tutup menu" : "Buka menu"}
          aria-expanded={mobileOpen}
          aria-controls={panelId}
          onClick={toggleMobile}
        >
          <span className={styles.burgerLine} />
          <span className={styles.burgerLine} />
        </button>
      </div>

      {/* ---------- Panel seluler ---------- */}
      <div
        id={panelId}
        ref={panelRef}
        className={cx(styles.panel, mobileOpen && styles.panelOpen)}
        data-lenis-prevent
        aria-hidden={!mobileOpen}
      >
        <nav className={styles.panelNav} aria-label="Navigasi seluler">
          {items.map((item, i) => {
            const links = linksOf(item);
            const active = isItemActive(pathname, item);
            const style = { "--i": i } as CSSProperties;

            if (links.length) {
              const hidden = hiddenGroups.has(i);
              const listId = `${uid}-g${i}`;
              return (
                <section
                  key={`${item.label}-${i}`}
                  className={cx(styles.group, hidden && styles.groupHidden)}
                  style={style}
                >
                  <button
                    type="button"
                    className={cx(styles.groupToggle, active && styles.groupActive)}
                    aria-expanded={!hidden}
                    aria-controls={listId}
                    onClick={() => toggleGroup(i)}
                  >
                    <span className={styles.groupLabel}>{item.label}</span>
                    <ChevronIcon />
                  </button>
                  <div id={listId} className={styles.groupBody}>
                    <ul className={styles.groupList}>
                      {links.map((l) => (
                        <li key={`${l.href}-${l.label}`}>
                          <NavAnchor
                            link={l}
                            active={isLinkActive(pathname, l)}
                            className={styles.panelLink}
                            onNavigate={closeAll}
                          />
                        </li>
                      ))}
                    </ul>
                  </div>
                </section>
              );
            }

            return (
              <div key={`${item.label}-${i}`} className={styles.group} style={style}>
                {item.href ? (
                  <NavAnchor
                    link={{ label: item.label, href: item.href, external: item.external }}
                    active={active}
                    className={cx(styles.panelTop, active && styles.panelTopActive)}
                    onNavigate={closeAll}
                  />
                ) : (
                  <span className={cx(styles.panelTop, styles.plain)}>{item.label}</span>
                )}
              </div>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
