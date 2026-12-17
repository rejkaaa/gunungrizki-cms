import { useCallback, useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  ChevronDown,
  ChevronsUpDown,
  LogOut,
  Menu as MenuIcon,
  Monitor,
  Search,
  X,
} from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import logoGunungRizki from "@public/assets/logonama_putih.png";
import { CommandPalette } from "./CommandPalette";
import { menuGroups, visibleMenuGroups } from "./navigation";
import styles from "./AppLayout.module.css";

export function AppLayout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const isPageEditor = /^\/halaman\/(?:baru|[^/]+)$/.test(pathname);
  const isPostEditor =
    /^\/artikel\/(?:baru|[^/]+)$/.test(pathname) ||
    /^\/produk\/(?:baru|[^/]+)$/.test(pathname);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(
    {
      utama: true,
      konten: true,
      publikasi: true,
      administrasi: true,
    },
  );

  useEffect(() => {
    if (!mobileOpen) return;

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setMobileOpen(false);
    }

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [mobileOpen]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.defaultPrevented) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!accountOpen) return;
    function onPointer(event: MouseEvent) {
      if (!accountRef.current?.contains(event.target as Node)) {
        setAccountOpen(false);
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setAccountOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [accountOpen]);

  const closePalette = useCallback(() => setPaletteOpen(false), []);

  const visibleGroups = visibleMenuGroups(user?.role === "ADMIN");

  const userName = user?.name?.trim() || "User";
  const initials = userName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toLocaleUpperCase("id-ID");
  const userRole = user?.role === "ADMIN" ? "Administrator" : "Editor";

  function toggleGroup(id: string) {
    setExpandedGroups((current) => ({ ...current, [id]: !current[id] }));
  }

  function closeMobileMenu() {
    setMobileOpen(false);
  }

  const crumb = findCrumb(pathname);

  return (
    <div
      className={`${styles.shell} ${isPageEditor || isPostEditor ? styles.rail : ""}`}
    >
      {
        <>
          <header className={styles.mobileHeader}>
            <button
              className={styles.mobileMenuButton}
              type="button"
              aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
              aria-expanded={mobileOpen}
              aria-controls="admin-navigation"
              onClick={() => setMobileOpen((open) => !open)}
            >
              {mobileOpen ? <X size={21} /> : <MenuIcon size={21} />}
            </button>
            <span className={styles.mobileRole}>{userRole}</span>
            <button
              className={styles.mobileMenuButton}
              type="button"
              aria-label="Search"
              onClick={() => setPaletteOpen(true)}
            >
              <Search size={19} />
            </button>
          </header>

          {mobileOpen && (
            <button
              className={styles.backdrop}
              type="button"
              aria-label="Close navigation"
              onClick={closeMobileMenu}
            />
          )}

          <aside
            id="admin-navigation"
            data-ui="admin-sidebar"
            className={`${styles.sidebar} ${mobileOpen ? styles.sidebarOpen : ""}`}
          >
            <div className={styles.sidebarHeader}>
              <img
                className={styles.sidebarLogo}
                src={logoGunungRizki}
                alt="Logo Gunung Rizki"
              />
            </div>

            <button
              className={styles.searchButton}
              type="button"
              onClick={() => {
                closeMobileMenu();
                setPaletteOpen(true);
              }}
            >
              <Search size={16} aria-hidden="true" />
              <span>Search</span>
              <kbd className={styles.searchKbd}>Ctrl K</kbd>
            </button>

            <nav className={styles.navigation} aria-label="CMS navigation">
              {visibleGroups.map((group) => {
                const isExpanded = expandedGroups[group.id];
                const groupPanelId = `admin-nav-${group.id}`;

                return (
                  <section className={styles.navGroup} key={group.id}>
                    <button
                      className={styles.groupToggle}
                      type="button"
                      aria-expanded={isExpanded}
                      aria-controls={groupPanelId}
                      onClick={() => toggleGroup(group.id)}
                    >
                      <span>{group.label}</span>
                      <ChevronDown
                        className={`${styles.groupChevron} ${isExpanded ? styles.groupChevronOpen : ""}`}
                        size={15}
                        aria-hidden="true"
                      />
                    </button>
                    <div id={groupPanelId} hidden={!isExpanded}>
                      <ul className={styles.navItems}>
                        {group.items.map(({ to, label, icon: Icon }) => (
                          <li key={to}>
                            <NavLink
                              to={to}
                              end={to === "/"}
                              onClick={closeMobileMenu}
                              className={({ isActive }) =>
                                `${styles.navItem} ${isActive ? styles.navItemActive : ""}`
                              }
                            >
                              <span className={styles.navIcon}>
                                <Icon
                                  size={17}
                                  strokeWidth={1.8}
                                  aria-hidden="true"
                                />
                              </span>
                              <span className={styles.navLabel}>{label}</span>
                              <span
                                className={styles.navActiveMark}
                                aria-hidden="true"
                              />
                            </NavLink>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </section>
                );
              })}
            </nav>

            <div className={styles.sidebarFooter} ref={accountRef}>
              {accountOpen && (
                <div className={styles.accountMenu} role="menu">
                  <div className={styles.accountIdentity}>
                    <span className={styles.accountName}>{userName}</span>
                    <span className={styles.accountEmail}>
                      {user?.email ?? userRole}
                    </span>
                  </div>
                  {user?.role === "ADMIN" && (
                    <button
                      className={styles.accountItem}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountOpen(false);
                        closeMobileMenu();
                        navigate("/sesi");
                      }}
                    >
                      <Monitor size={16} aria-hidden="true" />
                      <span>Active sessions</span>
                    </button>
                  )}
                  <button
                    className={styles.accountItem}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setAccountOpen(false);
                      closeMobileMenu();
                      setPaletteOpen(true);
                    }}
                  >
                    <Search size={16} aria-hidden="true" />
                    <span>Search everything</span>
                  </button>
                  <button
                    className={`${styles.accountItem} ${styles.accountDanger}`}
                    type="button"
                    role="menuitem"
                    onClick={logout}
                  >
                    <LogOut size={16} aria-hidden="true" />
                    <span>Sign out</span>
                  </button>
                </div>
              )}
              <button
                className={styles.accountButton}
                type="button"
                aria-haspopup="menu"
                aria-expanded={accountOpen}
                onClick={() => setAccountOpen((open) => !open)}
              >
                <span className={styles.userAvatar} aria-hidden="true">
                  {initials}
                </span>
                <span className={styles.userCopy}>
                  <span className={styles.userName}>{userName}</span>
                  <span className={styles.userRole}>{userRole}</span>
                </span>
                <ChevronsUpDown size={15} aria-hidden="true" />
              </button>
            </div>
          </aside>
        </>
      }

      <div
        className={`${styles.content} ${isPageEditor ? styles.editorContent : ""} ${isPostEditor ? styles.articleEditorContent : ""}`}
      >
        {!isPageEditor && !isPostEditor && (
          <div className={styles.topbar}>
            <nav className={styles.breadcrumb} aria-label="Breadcrumb">
              {crumb ? (
                <>
                  <span>{crumb.group}</span>
                  <span aria-hidden="true" className={styles.crumbSep}>
                    /
                  </span>
                  <strong>{crumb.item}</strong>
                </>
              ) : null}
            </nav>
            <button
              type="button"
              className={styles.topSearch}
              onClick={() => setPaletteOpen(true)}
            >
              <Search size={15} aria-hidden="true" />
              <span>Search everything</span>
              <kbd>Ctrl K</kbd>
            </button>
          </div>
        )}
        <div
          className={
            isPageEditor || isPostEditor ? styles.pageBare : styles.page
          }
        >
          <Outlet />
        </div>
      </div>

      {paletteOpen && (
        <CommandPalette
          isAdmin={user?.role === "ADMIN"}
          onClose={closePalette}
          onLogout={logout}
        />
      )}
    </div>
  );
}

function findCrumb(pathname: string) {
  let best: { group: string; item: string; len: number } | null = null;
  for (const group of menuGroups) {
    for (const item of group.items) {
      const match =
        item.to === "/"
          ? pathname === "/"
          : pathname === item.to || pathname.startsWith(`${item.to}/`);
      if (match && (!best || item.to.length > best.len)) {
        best = { group: group.label, item: item.label, len: item.to.length };
      }
    }
  }
  return best;
}
