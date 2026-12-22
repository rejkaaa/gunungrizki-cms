import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { CreateSliderDto } from './dto/create-slider.dto';
import { UpdateSliderDto } from './dto/update-slider.dto';
import { AuditAction } from '@prisma/client';
import { AuditService } from '../audit/audit.service';

function namaBanner(title: string | null) {
  return title?.trim() || 'banner tanpa judul';
}

@Injectable()
export class SLidersService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  async create(dto: CreateSliderDto, userId: string) {
    const media = await this.prisma.media.findUnique({
      where: { id: dto.imageId },
    });

    if (!media) {
      throw new BadRequestException('Gambar tidak ditemukan');
    }

    if (dto.mobileImageId) {
      const mobileMedia = await this.prisma.media.findUnique({
        where: { id: dto.mobileImageId },
      });

      if (!mobileMedia) {
        throw new BadRequestException('Gambar mobile tidak ditemukan');
      }
    }

    // Slider baru diletakkan di urutan terakhir
    const terakhir = await this.prisma.slider.findFirst({
      orderBy: { order: 'desc' },
      select: { order: true },
    });

    const slider = await this.prisma.slider.create({
      data: {
        imageId: dto.imageId,
        mobileImageId: dto.mobileImageId ?? null,
        title: dto.title,
        subtitle: dto.subtitle,
        description: dto.description,
        linkUrl: dto.linkUrl,
        linkText: dto.linkText,
        order: dto.order ?? (terakhir ? terakhir.order + 1 : 0),
        isActive: dto.isActive ?? true,
      },
      include: { image: true, mobileImage: true },
    });
    await this.audit.catat({
      action: AuditAction.CREATE,
      entity: 'Slider',
      entityId: slider.id,
      summary: `Menambah banner beranda: ${media.filename}`,
      userId,
    });

    return slider;
  }

  async findAll() {
    return this.prisma.slider.findMany({
      orderBy: { order: 'asc' },
      include: { image: true, mobileImage: true },
    });
  }

  async findActive() {
    return this.prisma.slider.findMany({
      where: { isActive: true },
      orderBy: { order: 'asc' },
      include: { image: true, mobileImage: true },
    });
  }

  async findOne(id: string) {
    const slider = await this.prisma.slider.findUnique({
      where: { id },
      include: { image: true, mobileImage: true },
    });

    if (!slider) {
      throw new NotFoundException('Slider tidak ditemukan');
    }
    return slider;
  }

  async update(id: string, dto: UpdateSliderDto, userId: string) {
    const slider = await this.findOne(id);

    if (dto.imageId) {
      const media = await this.prisma.media.findUnique({
        where: { id: dto.imageId },
      });

      if (!media) {
        throw new BadRequestException('Gambar tidak ditemukan');
      }
    }

    if (dto.mobileImageId) {
      const mobileMedia = await this.prisma.media.findUnique({
        where: { id: dto.mobileImageId },
      });

      if (!mobileMedia) {
        throw new BadRequestException('Gambar mobile tidak ditemukan');
      }
    }

    const hasil = await this.prisma.slider.update({
      where: { id },
      data: {
        imageId: dto.imageId,
        mobileImageId: dto.mobileImageId,
        title: dto.title,
        subtitle: dto.subtitle,
        description: dto.description,
        linkUrl: dto.linkUrl,
        linkText: dto.linkText,
        order: dto.order,
        isActive: dto.isActive,
      },
      include: { image: true, mobileImage: true },
    });
    const nama = namaBanner(hasil.title);

    const disembunyikan = dto.isActive === false && slider.isActive;
    const ditampilkan = dto.isActive === true && !slider.isActive;
    const gantiGambar = dto.imageId && dto.imageId !== slider.imageId;
    const gantiGambarMobile =
      dto.mobileImageId !== undefined &&
      dto.mobileImageId !== slider.mobileImageId;

    await this.audit.catat({
      action: AuditAction.UPDATE,
      entity: 'Slider',
      entityId: id,
      summary: disembunyikan
        ? `Menyembunyikan banner: ${nama}`
        : ditampilkan
          ? `Menampilkan banner: ${nama}`
          : gantiGambar
            ? `Mengganti gambar banner: ${nama}`
            : gantiGambarMobile
              ? dto.mobileImageId
                ? `Mengganti gambar mobile banner: ${nama}`
                : `Menghapus gambar mobile banner: ${nama}`
              : `Mengubah banner: ${nama}`,
      userId,
    });

    return hasil;
  }

  async reorder(ids: string[], userId: string) {
    await this.prisma.$transaction(
      ids.map((id, index) =>
        this.prisma.slider.update({
          where: { id },
          data: { order: index },
        }),
      ),
    );

    await this.audit.catat({
      action: AuditAction.UPDATE,
      entity: 'Slider',
      summary: `Mengubah urutan banner beranda (${ids.length} banner)`,
      userId,
    });

    return this.findAll();
  }

  async remove(id: string, userId: string) {
    const slider = await this.findOne(id);

    await this.prisma.slider.delete({ where: { id } });

    await this.audit.catat({
      action: AuditAction.DELETE,
      entity: 'Slider',
      entityId: id,
      summary: `Menghapus banner: ${namaBanner(slider.title)}`,
      userId,
    });

    return { message: 'Slider berhasil dihapus' };
  }
}
