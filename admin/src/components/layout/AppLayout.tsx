import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  ChevronRight,
  FileText,
  LogOut,
  Package,
  FileArchive,
  ScrollText,
  FileStack,
  GalleryHorizontal,
  Tags,
  LayoutDashboard,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import { Monitor } from "lucide-react";

export function AppLayout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const isPageEditor = /^\/halaman\/(?:baru|[^/]+)$/.test(pathname);

  const menu = [
    { to: "/", label: "Beranda", icon: LayoutDashboard },
    { to: "/artikel", label: "Artikel", icon: FileText },
    // { to: "/media", label: "Media", icon: Image },
    { to: "/halaman", label: "Halaman", icon: FileStack },
    { to: "/produk", label: "Produk", icon: Package },
    { to: "/laporan", label: "Laporan", icon: FileArchive },
    { to: "/slider", label: "Slider", icon: GalleryHorizontal },
    { to: "/kategori", label: "Kategori", icon: Tags },
    { to: "/sesi", label: "Sesi Aktif", icon: Monitor },
  ];

  if (user?.role === "ADMIN") {
    menu.push({ to: "/tempat-sampah", label: "Tempat Sampah", icon: Trash2 });
    menu.push({ to: "/aktivitas", label: "Aktivitas", icon: ScrollText });
  }
  return (
    <div className={`flex min-h-screen bg-slate-50 ${isPageEditor ? "page-editor-app-shell" : ""}`}>
      <aside className={`flex w-60 flex-col border-r border-slate-200 bg-white ${isPageEditor ? "page-editor-nav" : ""}`}>
        <div className="border-b border-slate-200 px-5 py-4">
          <p className="font-semibold text-slate-800">BPR Gunung Rizki</p>
          <p className="text-xs text-slate-500">Pengelola Konten</p>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {menu.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-md px-3 py-2 text-sm ${
                  isActive
                    ? "bg-brand-50 font-medium text-brand-700"
                    : "text-slate-600 hover:bg-slate-100"
                }`
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-slate-200 p-3">
          <p className="px-3 text-sm font-medium text-slate-700">
            {user?.name}
          </p>
          <p className="px-3 pb-2 text-xs text-slate-500">
            {user?.role === "ADMIN" ? "Administrator" : "Editor"}
          </p>
          <button
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-slate-600 hover:bg-slate-100"
          >
            <LogOut size={18} />
            Keluar
          </button>
        </div>
        {isPageEditor && (
          <button type="button" className="page-editor-nav-handle" aria-label="Tampilkan navigasi admin">
            <ChevronRight size={16} />
          </button>
        )}
      </aside>

      <main className={`min-w-0 ${isPageEditor ? "w-full flex-none" : "flex-1 overflow-x-hidden"}`}>
        <Outlet />
      </main>
    </div>
  );
}
