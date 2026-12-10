import { BadRequestException, Injectable } from '@nestjs/common';
import { AuditAction } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { UpdateSiteSettingsDto } from './dto/update-site-settings.dto';

const ID = 'default';

const MEDIA_SELECT = {
  id: true,
  filename: true,
  storedName: true,
  alt: true,
  width: true,
  height: true,
} as const;

@Injectable()
export class SiteSettingsService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  async get() {
    const row = await this.prisma.siteSetting.findUnique({
      where: { id: ID },
      include: { defaultOgImage: { select: MEDIA_SELECT } },
    });
    return (
      row ?? {
        id: ID,
        defaultOgImageId: null,
        defaultOgImage: null,
        siteDescription: null,
        updatedAt: null,
      }
    );
  }

  async update(dto: UpdateSiteSettingsDto, userId: string) {
    const data: { defaultOgImageId?: string | null; siteDescription?: string | null } = {};

    if (dto.defaultOgImageId !== undefined) {
      if (dto.defaultOgImageId) {
        const media = await this.prisma.media.findUnique({
          where: { id: dto.defaultOgImageId },
          select: { mimeType: true },
        });
        if (!media || !media.mimeType.startsWith('image/')) {
          throw new BadRequestException('Gambar tidak ditemukan atau bukan gambar');
        }
      }
      data.defaultOgImageId = dto.defaultOgImageId || null;
    }
    if (dto.siteDescription !== undefined) {
      data.siteDescription = dto.siteDescription?.trim() || null;
    }

    const row = await this.prisma.siteSetting.upsert({
      where: { id: ID },
      create: { id: ID, ...data },
      update: data,
      include: { defaultOgImage: { select: MEDIA_SELECT } },
    });

    await this.audit.catat({
      action: AuditAction.UPDATE,
      entity: 'SiteSetting',
      entityId: ID,
      summary: 'Mengubah pengaturan SEO situs',
      userId,
    });

    return row;
  }
}
