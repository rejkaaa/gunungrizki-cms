import { AuditService } from './audit.service';
import { positiveInt } from '../../common/utils/query.util';
import { AuditAction, Role } from '@prisma/client';
import {
  BadRequestException,
  Controller,
  Get,
  Ip,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import type { Response } from 'express';

@Controller('audit-logs')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get('export')
  async export(
    @Query('dari') dari: string,
    @Query('sampai') sampai: string,
    @CurrentUser('id') userId: string,
    @Ip() ipAddress: string,
    @Res() res: Response,
  ) {
    const tanggalDari = this.parseTanggal(dari, 'dari');
    const tanggalSampai = this.parseTanggal(sampai, 'sampai');

    tanggalSampai.setUTCHours(23, 59, 59, 999);

    if (tanggalDari > tanggalSampai) {
      throw new BadRequestException(
        'Tanggal mulai tidak boleh setelah tanggal akhir',
      );
    }

    // Dicatat sebelum query supaya aksi ekspor ikut masuk ke berkasnya.
    await this.auditService.catat({
      action: AuditAction.EXPORT,
      entity: 'AuditLog',
      summary: `Mengekspor audit log periode ${dari} s.d. ${sampai}`,
      userId,
      ipAddress,
    });

    const logs = await this.auditService.findForExport(
      tanggalDari,
      tanggalSampai,
    );

    const baris: string[][] = [
      [
        'Waktu',
        'Pengguna',
        'Email',
        'Aksi',
        'Objek',
        'ID Objek',
        'Ringkasan',
        'Alamat IP',
      ],
      ...logs.map((log) => [
        log.createdAt.toISOString(),
        log.user?.name ?? '(dihapus)',
        log.user?.email ?? '',
        log.action,
        log.entity,
        log.entityId ?? '',
        log.summary ?? '',
        log.ipAddress ?? '',
      ]),
    ];

    const csv = baris
      .map((row) =>
        row
          .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
          .join(','),
      )
      .join('\n');

    const namaBerkas = `audit-log-${dari}-sd-${sampai}.csv`;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${namaBerkas}"`,
    );

    // BOM membuat Excel Windows membaca UTF-8 dengan benar.
    return res.send('\uFEFF' + csv);
  }

  @Get()
  findAll(
    @Query('page') page?: string,
    @Query('entity') entity?: string,
    @Query('userId') userId?: string,
    @Query('action') action?: AuditAction,
  ) {
    return this.auditService.findAll({
      page: positiveInt(page, 1),
      entity,
      userId,
      action,
    });
  }

  private parseTanggal(value: string | undefined, nama: string) {
    if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      throw new BadRequestException(
        `Parameter tanggal "${nama}" wajib memakai format YYYY-MM-DD`,
      );
    }

    const tanggal = new Date(`${value}T00:00:00.000Z`);

    if (
      Number.isNaN(tanggal.getTime()) ||
      tanggal.toISOString().slice(0, 10) !== value
    ) {
      throw new BadRequestException(`Parameter tanggal "${nama}" tidak valid`);
    }

    return tanggal;
  }
}
