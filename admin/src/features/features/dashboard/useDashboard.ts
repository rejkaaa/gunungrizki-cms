import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { AuditLog } from '@/features/audit/useAuditLogs';

export type DashboardStats = {
  ringkasan: {
    artikelTerbit: number;
    artikelDraf: number;
    halaman: number;
    produk: number;
    dokumen: number;
    media: number;
    sliderAktif: number;
  };
  aktivitas: AuditLog[];
  artikelTerbaru: {
    id: string;
    title: string;
    status: 'DRAFT' | 'PUBLISHED';
    updatedAt: string;
  }[];
};

export function useDashboard() {
  return useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => {
      const res = await api.get('/dashboard/stats');
      return res.data as DashboardStats;
    },
  });
}
