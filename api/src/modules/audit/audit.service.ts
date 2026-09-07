import { Injectable, Logger } from '@nestjs/common';
import { AuditAction } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { Cron, CronExpression } from '@nestjs/schedule';

type CatatInput = {
  action: AuditAction;
  entity: string;
  entityId?: string;
  summary?: string;
  userId?: string;
  ipAddress?: string;
};

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private prisma: PrismaService) {}

  /** Mencatat aktivitas. Kegagalan di sini tidak boleh menggagalkan aksi utama. */
  async catat(input: CatatInput) {
    try {
      await this.prisma.auditLog.create({ data: input });
    } catch (err) {
      console.error('Gagal menulis audit log:', err);
    }
  }

  async findAll(params: {
    page?: number;
    limit?: number;
    entity?: string;
    userId?: string;
    action?: AuditAction;
  }) {
    const page = params.page ?? 1;
    const limit = params.limit ?? 50;
    const skip = (page - 1) * limit;

    const where = {
      ...(params.entity ? { entity: params.entity } : {}),
      ...(params.userId ? { userId: params.userId } : {}),
      ...(params.action ? { action: params.action } : {}),
    };

    const [data, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { id: true, name: true, email: true } } },
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return {
      data,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async findForExport(dari: Date, sampai: Date) {
    return this.prisma.auditLog.findMany({
      where: {
        createdAt: {
          gte: dari,
          lte: sampai,
        },
      },
      orderBy: { createdAt: 'asc' },
      include: {
        user: { select: { name: true, email: true } },
      },
    });
  }

  /**
   * Retensi audit hanya memberi peringatan.
   * Penghapusan tetap harus diputuskan dan dilakukan secara sadar oleh Admin.
   */
  @Cron(CronExpression.EVERY_WEEK)
  async arsipkanLogLama() {
    const batas = new Date();
    batas.setFullYear(batas.getFullYear() - 2);

    const jumlah = await this.prisma.auditLog.count({
      where: { createdAt: { lt: batas } },
    });

    if (jumlah === 0) return;

    this.logger.warn(
      `Ada ${jumlah} catatan audit lebih dari 2 tahun. Ekspor sebelum dihapus.`,
    );
  }
}
