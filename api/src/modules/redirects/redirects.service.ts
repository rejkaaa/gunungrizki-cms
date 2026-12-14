import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AuditAction, Prisma } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateRedirectDto, INTERNAL_PATH } from './dto/create-redirect.dto';

// Bagian situs yang dilayani aplikasi lain; tidak boleh dijadikan alamat asal pengalihan.
const RESERVED_PREFIX = /^\/(api|_next|uploads)(\/|$)/;

function normalize(path: string) {
  const trimmed = path.trim();
  return trimmed.length > 1 ? trimmed.replace(/\/+$/, '') : trimmed;
}

@Injectable()
export class RedirectsService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  /** Daftar ringkas untuk situs publik (dibaca oleh proxy Next.js). */
  listPublic() {
    return this.prisma.redirect.findMany({
      select: { fromPath: true, toPath: true },
      orderBy: { createdAt: 'asc' },
    });
  }

  list() {
    return this.prisma.redirect.findMany({ orderBy: { createdAt: 'desc' } });
  }

  /**
   * Mencatat pindahnya alamat lama ke alamat baru tanpa membuat rantai atau putaran:
   * - redirect yang menuju alamat lama dialihkan langsung ke alamat baru,
   * - redirect yang berasal dari alamat baru dihapus (alamat itu hidup lagi).
   */
  async recordMove(
    oldPath: string,
    newPath: string,
    tx: Prisma.TransactionClient | PrismaService = this.prisma,
  ) {
    const from = normalize(oldPath);
    const to = normalize(newPath);
    if (!from || !to || from === to) return;

    await tx.redirect.deleteMany({ where: { fromPath: to } });
    await tx.redirect.updateMany({ where: { toPath: from }, data: { toPath: to } });
    await tx.redirect.upsert({
      where: { fromPath: from },
      create: { fromPath: from, toPath: to, auto: true },
      update: { toPath: to },
    });
  }

  async create(dto: CreateRedirectDto, userId: string) {
    const fromPath = normalize(dto.fromPath);
    const toPath = normalize(dto.toPath);
    // Lapis kedua selain validasi DTO: alamat harus tetap internal setelah dirapikan.
    if (!INTERNAL_PATH.test(fromPath) || !INTERNAL_PATH.test(toPath)) {
      throw new BadRequestException('Alamat harus di dalam situs, diawali "/" dan tanpa domain');
    }
    if (RESERVED_PREFIX.test(fromPath)) {
      throw new BadRequestException('Alamat ini dipakai sistem dan tidak bisa dialihkan');
    }
    if (fromPath === toPath) {
      throw new BadRequestException('Alamat asal dan tujuan tidak boleh sama');
    }
    if (fromPath === '/') {
      throw new BadRequestException('Beranda tidak bisa dialihkan');
    }
    const loop = await this.prisma.redirect.findUnique({ where: { fromPath: toPath } });
    if (loop) {
      throw new BadRequestException(
        'Alamat tujuan sendiri sudah dialihkan ke tempat lain; ubah ke tujuan akhir agar tidak berantai',
      );
    }
    const row = await this.prisma.redirect.upsert({
      where: { fromPath },
      create: { fromPath, toPath, auto: false },
      update: { toPath, auto: false },
    });
    await this.audit.catat({
      action: AuditAction.CREATE,
      entity: 'Redirect',
      entityId: row.id,
      summary: `Menambah pengalihan ${fromPath} → ${toPath}`,
      userId,
    });
    return row;
  }

  async remove(id: string, userId: string) {
    const row = await this.prisma.redirect.findUnique({ where: { id } });
    if (!row) throw new NotFoundException('Pengalihan tidak ditemukan');
    await this.prisma.redirect.delete({ where: { id } });
    await this.audit.catat({
      action: AuditAction.DELETE,
      entity: 'Redirect',
      entityId: id,
      summary: `Menghapus pengalihan ${row.fromPath} → ${row.toPath}`,
      userId,
    });
    return { success: true };
  }
}
