import { Routes, Route, Navigate } from "react-router-dom";
import { ProtectedRoute } from "@/features/auth/ProtectedRoute";
import { AppLayout } from "@/components/layout/AppLayout";
import { LoginPage } from "@/routes/LoginPage";
import { PostListPage } from "@/routes/posts/PostListPage";
import { PostFormPage } from "@/routes/posts/PostFormPage";
import { MediaPage } from "@/routes/media/MediaPage";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Navigate to="/artikel" replace />} />
          <Route path="/artikel" element={<PostListPage />} />
          <Route path="/artikel/baru" element={<PostFormPage />} />
          <Route path="/artikel/:id" element={<PostFormPage />} />
          <Route path="/media" element={<MediaPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
