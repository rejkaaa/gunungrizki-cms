import { Injectable } from '@nestjs/common';
import { PostStatus } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { Role } from '@prisma/client';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async getStats(userRole: Role) {
    const [
      artikelTerbit,
      artikelDraf,
      halaman,
      produk,
      dokumen,
      media,
      sliderAktif,
      artikelTerbaru,
    ] = await Promise.all([
      this.prisma.post.count({ where: { status: PostStatus.PUBLISHED } }),
      this.prisma.post.count({ where: { status: PostStatus.DRAFT } }),
      this.prisma.page.count({ where: { status: PostStatus.PUBLISHED } }),
      this.prisma.product.count({ where: { status: PostStatus.PUBLISHED } }),
      this.prisma.document.count({ where: { status: PostStatus.PUBLISHED } }),
      this.prisma.media.count(),
      this.prisma.slider.count({ where: { isActive: true } }),
      this.prisma.post.findMany({
        take: 5,
        orderBy: { updatedAt: 'desc' },
        select: {
          id: true,
          title: true,
          status: true,
          updatedAt: true,
        },
      }),
    ]);

    const aktivitas =
      userRole === Role.ADMIN
        ? await this.prisma.auditLog.findMany({
            take: 8,
            orderBy: { createdAt: 'desc' },
            include: { user: { select: { name: true } } },
          })
        : [];

    return {
      ringkasan: {
        artikelTerbit,
        artikelDraf,
        halaman,
        produk,
        dokumen,
        media,
        sliderAktif,
      },
      aktivitas,
      artikelTerbaru,
    };
  }
}
