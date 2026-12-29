import { Routes, Route, Navigate } from "react-router-dom";
import { ProtectedRoute } from "@/features/auth/ProtectedRoute";
import { AdminOnlyRoute } from "@/features/auth/AdminOnlyRoute";
import { AppLayout } from "@/components/layout/AppLayout";
import { LoginPage } from "@/routes/LoginPage";
import { PostListPage } from "@/routes/posts/PostListPage";
import { PostFormPage } from "@/routes/posts/PostFormPage";
import { MediaPage } from "@/routes/media/MediaPage";
import { PageListPage } from "./routes/pages/PageListPage";
import { PageFormPage } from "./routes/pages/PageFormPage";
import { ProductListPage } from "@/routes/products/ProductListPage";
import { ProductFormPage } from "@/routes/products/ProductFormPage";
import { DocumentListPage } from "@/routes/documents/DocumentListPage";
import { SliderListPage } from "@/routes/sliders/SliderListPage";
import { AnnouncementsPage } from "@/routes/announcements/AnnouncementsPage";
import { SiteSettingsPage } from "@/routes/site-settings/SiteSettingsPage";
import { RedirectsPage } from "@/routes/site-settings/RedirectsPage";
import { ActivityPage } from "./routes/audit/ActivityPage";
import { DashboardPage } from "@/routes/dashboard/DashboardPage";
import { SessionsPage } from "./routes/auth/SessionsPage";
import { TrashPage } from "./routes/trash/TrashPage";
import { UserManagementPage } from "./routes/users/UserManagementPage";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/artikel" element={<PostListPage />} />
          <Route path="/artikel/baru" element={<PostFormPage />} />
          <Route path="/artikel/:id" element={<PostFormPage />} />
          <Route path="/media" element={<MediaPage />} />
          <Route path="/halaman" element={<PageListPage />} />
          <Route path="/halaman/baru" element={<PageFormPage />} />
          <Route path="/halaman/:id" element={<PageFormPage />} />
          <Route path="/produk" element={<ProductListPage />} />
          <Route path="/produk/baru" element={<ProductFormPage />} />
          <Route path="/produk/:id" element={<ProductFormPage />} />
          <Route path="/laporan" element={<DocumentListPage />} />
          <Route path="/slider" element={<SliderListPage />} />
          <Route path="/pengumuman" element={<AnnouncementsPage />} />
          <Route path="/pengaturan-seo" element={<SiteSettingsPage />} />
          <Route path="/pengalihan" element={<RedirectsPage />} />
          <Route path="/kategori" element={<Navigate to="/artikel?tab=kategori" replace />} />
          <Route element={<AdminOnlyRoute />}>
            <Route path="/aktivitas" element={<ActivityPage />} />
            <Route path="/sesi" element={<SessionsPage />} />
            <Route path="/tempat-sampah" element={<TrashPage />} />
            <Route path="/pengguna" element={<UserManagementPage />} />
          </Route>
        </Route>
      </Route>
    </Routes>
  );
}
