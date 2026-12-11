import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  ChevronDown,
  FileArchive,
  FileStack,
  FileText,
  GalleryHorizontal,
  Images,
  LayoutDashboard,
  LogOut,
  Menu as MenuIcon,
  Monitor,
  Package,
  Route as RouteIcon,
  ScrollText,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import logoGunungRizki from "@public/assets/logonama_putih.png";
import styles from "./AppLayout.module.css";

type MenuItem = {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
};

type MenuGroup = {
  id: string;
  label: string;
  items: MenuItem[];
};

const menuGroups: MenuGroup[] = [
  {
    id: "utama",
    label: "Main",
    items: [{ to: "/", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    id: "konten",
    label: "Content",
    items: [
      { to: "/artikel", label: "Articles", icon: FileText },
      { to: "/media", label: "Media Library", icon: Images },
      { to: "/halaman", label: "Pages", icon: FileStack },
      { to: "/produk", label: "Products", icon: Package },
    ],
  },
  {
    id: "publikasi",
    label: "Publishing",
    items: [
      { to: "/laporan", label: "Reports", icon: FileArchive },
      { to: "/slider", label: "Homepage Slider", icon: GalleryHorizontal },
      { to: "/pengaturan-seo", label: "SEO Settings", icon: Search },
      // { to: "/pengalihan", label: "Redirects", icon: RouteIcon },
    ],
  },
  {
    id: "administrasi",
    label: "Administration",
    items: [],
  },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const isPageEditor = /^\/halaman\/(?:baru|[^/]+)$/.test(pathname);
  const isPostEditor = /^\/artikel\/(?:baru|[^/]+)$/.test(pathname);
  const [mobileOpen, setMobileOpen] = useState(false);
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

  const groups = menuGroups.map((group) => ({
    ...group,
    items: [...group.items],
  }));

  if (user?.role === "ADMIN") {
    groups
      .find((group) => group.id === "administrasi")
      ?.items.push(
        { to: "/sesi", label: "Active Sessions", icon: Monitor },
        { to: "/pengguna", label: "User Management", icon: Users },
        { to: "/tempat-sampah", label: "Trash", icon: Trash2 },
        { to: "/aktivitas", label: "Activity", icon: ScrollText },
      );
  }

  const visibleGroups = groups.filter((group) => group.items.length > 0);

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

  return (
    <div
      className={`${styles.shell} ${isPageEditor ? styles.editorShell : ""}`}
    >
      {!isPageEditor && (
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
              <span className={styles.brandAccent} aria-hidden="true" />
            </div>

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

            <div className={styles.sidebarFooter}>
              <div className={styles.userIdentity}>
                <span className={styles.userAvatar} aria-hidden="true">
                  {initials}
                </span>
                <span className={styles.userCopy}>
                  <span className={styles.userName}>{userName}</span>
                  <span className={styles.userRole}>{userRole}</span>
                </span>
              </div>
              <button
                className={styles.logoutButton}
                type="button"
                onClick={logout}
              >
                <LogOut size={17} aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </div>
          </aside>
        </>
      )}

      <div
        className={`${styles.content} ${isPageEditor ? styles.editorContent : ""} ${isPostEditor ? styles.articleEditorContent : ""}`}
      >
        <Outlet />
      </div>
    </div>
  );
}
