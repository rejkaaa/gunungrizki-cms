import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditAction } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateAnnouncementDto } from './dto/create-announcement.dto';
import { UpdateAnnouncementDto } from './dto/update-announcement.dto';
import {
  isImageOnly,
  isPopup,
  liveWhere,
  parseWindow,
  safeLinkUrl,
  textOrNull,
} from './announcement.util';

@Injectable()
export class AnnouncementsService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  findAll() {
    return this.prisma.announcement.findMany({
      orderBy: { createdAt: 'desc' },
      include: { image: true },
    });
  }

  /** Bentuk publik: hanya kolom yang dibutuhkan situs, diurutkan kritis lebih dulu. */
  async findActive() {
    const rows = await this.prisma.announcement.findMany({
      where: liveWhere(new Date()),
      orderBy: [{ level: 'asc' }, { createdAt: 'desc' }],
      include: {
        image: {
          select: { storedName: true, width: true, height: true, alt: true },
        },
      },
    });

    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      summary: row.summary,
      body: row.body,
      level: row.level,
      popup: isPopup(row.level, row.showPopup),
      imageOnly: isImageOnly(row.level, row.imageOnly, !!row.image),
      linkUrl: row.linkUrl,
      linkText: row.linkText,
      endsAt: row.endsAt,
      image: row.image
        ? {
            storedName: row.image.storedName,
            width: row.image.width,
            height: row.image.height,
            alt: textOrNull(row.imageAlt) ?? textOrNull(row.image.alt) ?? '',
          }
        : null,
    }));
  }

  async findOne(id: string) {
    const row = await this.prisma.announcement.findUnique({
      where: { id },
      include: { image: true },
    });
    if (!row) throw new NotFoundException('Pengumuman tidak ditemukan');
    return row;
  }

  /** Gambar harus ada di pustaka dan wajib punya teks alternatif. */
  private async cekGambar(
    imageId: string | null,
    imageAlt: string | null,
  ): Promise<void> {
    if (!imageId) return;
    const media = await this.prisma.media.findUnique({
      where: { id: imageId },
      select: { alt: true },
    });
    if (!media) throw new BadRequestException('Gambar tidak ditemukan');
    if (!imageAlt && !textOrNull(media.alt)) {
      throw new BadRequestException('Teks alternatif gambar wajib diisi');
    }
  }

  /** Mode gambar saja memerlukan gambar dan tidak boleh dipakai pengumuman Kritis. */
  private cekGambarSaja(
    level: string,
    imageId: string | null,
    imageOnly: boolean,
  ): void {
    if (!imageOnly) return;
    if (!imageId) {
      throw new BadRequestException('Mode gambar saja memerlukan gambar');
    }
    if (level === 'CRITICAL') {
      throw new BadRequestException(
        'Pengumuman Kritis harus memuat teks, tidak bisa hanya gambar',
      );
    }
  }

  async create(dto: CreateAnnouncementDto, userId: string) {
    const imageId = dto.imageId ?? null;
    const imageAlt = textOrNull(dto.imageAlt);
    await this.cekGambar(imageId, imageAlt);
    this.cekGambarSaja(dto.level ?? 'INFO', imageId, dto.imageOnly ?? false);
    const { startsAt, endsAt } = parseWindow(dto.startsAt, dto.endsAt);

    const row = await this.prisma.announcement.create({
      data: {
        title: dto.title.trim(),
        summary: dto.summary.trim(),
        body: textOrNull(dto.body),
        level: dto.level ?? 'INFO',
        showPopup: dto.showPopup ?? false,
        imageOnly: dto.imageOnly ?? false,
        linkUrl: safeLinkUrl(dto.linkUrl),
        linkText: textOrNull(dto.linkText),
        imageId,
        imageAlt,
        startsAt,
        endsAt,
        isActive: dto.isActive ?? true,
      },
      include: { image: true },
    });

    await this.audit.catat({
      action: AuditAction.CREATE,
      entity: 'Announcement',
      entityId: row.id,
      summary: `Menambah pengumuman: ${row.title}`,
      userId,
    });
    return row;
  }

  async update(id: string, dto: UpdateAnnouncementDto, userId: string) {
    const lama = await this.findOne(id);

    const imageId = dto.imageId !== undefined ? dto.imageId : lama.imageId;
    const imageAlt =
      dto.imageAlt !== undefined ? textOrNull(dto.imageAlt) : lama.imageAlt;
    await this.cekGambar(imageId, imageAlt);
    this.cekGambarSaja(
      dto.level ?? lama.level,
      imageId,
      dto.imageOnly ?? lama.imageOnly,
    );

    const jendela = parseWindow(
      dto.startsAt !== undefined ? dto.startsAt : lama.startsAt,
      dto.endsAt !== undefined ? dto.endsAt : lama.endsAt,
    );

    const row = await this.prisma.announcement.update({
      where: { id },
      data: {
        title: dto.title?.trim(),
        summary: dto.summary?.trim(),
        body: dto.body !== undefined ? textOrNull(dto.body) : undefined,
        level: dto.level,
        showPopup: dto.showPopup,
        imageOnly: dto.imageOnly,
        linkUrl:
          dto.linkUrl !== undefined ? safeLinkUrl(dto.linkUrl) : undefined,
        linkText:
          dto.linkText !== undefined ? textOrNull(dto.linkText) : undefined,
        imageId: dto.imageId !== undefined ? imageId : undefined,
        imageAlt: dto.imageAlt !== undefined ? imageAlt : undefined,
        startsAt: dto.startsAt !== undefined ? jendela.startsAt : undefined,
        endsAt: dto.endsAt !== undefined ? jendela.endsAt : undefined,
        isActive: dto.isActive,
      },
      include: { image: true },
    });

    const disembunyikan = dto.isActive === false && lama.isActive;
    const ditampilkan = dto.isActive === true && !lama.isActive;
    await this.audit.catat({
      action: AuditAction.UPDATE,
      entity: 'Announcement',
      entityId: id,
      summary: disembunyikan
        ? `Menyembunyikan pengumuman: ${row.title}`
        : ditampilkan
          ? `Menampilkan pengumuman: ${row.title}`
          : `Mengubah pengumuman: ${row.title}`,
      userId,
    });
    return row;
  }

  async remove(id: string, userId: string) {
    const row = await this.findOne(id);
    await this.prisma.announcement.delete({ where: { id } });
    await this.audit.catat({
      action: AuditAction.DELETE,
      entity: 'Announcement',
      entityId: id,
      summary: `Menghapus pengumuman: ${row.title}`,
      userId,
    });
    return { message: 'Pengumuman berhasil dihapus' };
  }
}
