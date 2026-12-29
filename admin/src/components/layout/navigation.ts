import {
  FileArchive,
  FileStack,
  FileText,
  GalleryHorizontal,
  Images,
  LayoutDashboard,
  Megaphone,
  Monitor,
  Package,
  ScrollText,
  Search,
  Trash2,
  Users,
} from "lucide-react";

export type MenuItem = {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  adminOnly?: boolean;
};

export type MenuGroup = {
  id: string;
  label: string;
  items: MenuItem[];
};

export const menuGroups: MenuGroup[] = [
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
      { to: "/pengumuman", label: "Announcements", icon: Megaphone },
      { to: "/pengaturan-seo", label: "SEO Settings", icon: Search },
    ],
  },
  {
    id: "administrasi",
    label: "Administration",
    items: [
      { to: "/sesi", label: "Active Sessions", icon: Monitor, adminOnly: true },
      { to: "/pengguna", label: "User Management", icon: Users, adminOnly: true },
      { to: "/tempat-sampah", label: "Trash", icon: Trash2, adminOnly: true },
      { to: "/aktivitas", label: "Activity", icon: ScrollText, adminOnly: true },
    ],
  },
];

/** Groups with admin-only items removed for non-admins; empty groups dropped. */
export function visibleMenuGroups(isAdmin: boolean): MenuGroup[] {
  return menuGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => isAdmin || !item.adminOnly),
    }))
    .filter((group) => group.items.length > 0);
}
