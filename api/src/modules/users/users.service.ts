import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { Role } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { AuditAction } from '@prisma/client';
import { AuditService } from '../audit/audit.service';

const AMAN = {
  id: true,
  name: true,
  username: true,
  email: true,
  role: true,
  isActive: true,
  lastLoginAt: true,
  createdAt: true,
};

@Injectable()
export class UsersService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  async create(dto: CreateUserDto, pelakuId: string) {
    const username = dto.username.trim().toLowerCase();
    const [existingEmail, existingUsername] = await Promise.all([
      this.prisma.user.findUnique({ where: { email: dto.email } }),
      this.prisma.user.findUnique({ where: { username } }),
    ]);

    if (existingEmail) {
      throw new ConflictException('Email sudah terdaftar');
    }
    if (existingUsername) {
      throw new ConflictException('Username sudah digunakan');
    }

    const password = await bcrypt.hash(dto.password, 12);

    const user = await this.prisma.user.create({
      data: {
        name: dto.name,
        username,
        email: dto.email,
        password,
        role: dto.role,
      },
      select: AMAN,
    });
    await this.audit.catat({
      action: AuditAction.CREATE,
      entity: 'User',
      entityId: user.id,
      summary: `Membuat akun ${user.role}: ${user.name} (@${user.username}, ${user.email})`,
      userId: pelakuId,
    });

    return user;
  }

  async findAll() {
    return this.prisma.user.findMany({
      orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
      select: {
        ...AMAN,
        _count: { select: { posts: true } },
      },
    });
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: AMAN,
    });

    if (!user) {
      throw new NotFoundException('Pengguna tidak ditemukan');
    }

    return user;
  }

  async update(id: string, dto: UpdateUserDto, pelakuId: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });

    if (!user) {
      throw new NotFoundException('Pengguna tidak ditemukan');
    }

    const username = dto.username?.trim().toLowerCase();
    if (username && username !== user.username) {
      const pemilikUsername = await this.prisma.user.findUnique({
        where: { username },
        select: { id: true },
      });
      if (pemilikUsername) {
        throw new ConflictException('Username sudah digunakan');
      }
    }
    const data = {
      ...dto,
      ...(username ? { username } : {}),
    };

    // Jangan sampai admin mengunci dirinya sendiri
    if (id === pelakuId) {
      if (dto.isActive === false) {
        throw new BadRequestException(
          'Anda tidak bisa menonaktifkan akun sendiri',
        );
      }

      if (dto.role && dto.role !== user.role) {
        throw new BadRequestException(
          'Anda tidak bisa mengubah peran akun sendiri',
        );
      }
    }

    // Sistem harus selalu punya minimal satu admin aktif
    if (
      user.role === Role.ADMIN &&
      (dto.role === Role.EDITOR || dto.isActive === false)
    ) {
      const adminAktif = await this.prisma.user.count({
        where: { role: Role.ADMIN, isActive: true },
      });

      if (adminAktif <= 1) {
        throw new BadRequestException(
          'Sistem harus memiliki minimal satu administrator aktif',
        );
      }
    }

    const hasil =
      dto.isActive === false
        ? await this.prisma.$transaction(async (tx) => {
            const updated = await tx.user.update({
              where: { id },
              data,
              select: AMAN,
            });
            await tx.refreshToken.updateMany({
              where: { userId: id, revokedAt: null },
              data: { revokedAt: new Date() },
            });
            return updated;
          })
        : await this.prisma.user.update({
            where: { id },
            data,
            select: AMAN,
          });

    const perubahan: string[] = [];

    if (dto.role && dto.role !== user.role) {
      perubahan.push(`peran ${user.role} menjadi ${dto.role}`);
    }

    if (dto.isActive === false && user.isActive) {
      perubahan.push('akun dinonaktifkan');
    }

    if (dto.isActive === true && !user.isActive) {
      perubahan.push('akun diaktifkan kembali');
    }

    if (dto.name && dto.name !== user.name) {
      perubahan.push(`nama diubah menjadi "${dto.name}"`);
    }
    if (username && username !== user.username) {
      perubahan.push(`username diubah menjadi @${username}`);
    }

    if (perubahan.length > 0) {
      await this.audit.catat({
        action: AuditAction.UPDATE,
        entity: 'User',
        entityId: id,
        summary: `${hasil.email}: ${perubahan.join(', ')}`,
        userId: pelakuId,
      });
    }

    return hasil;
  }

  async resetPassword(id: string, newPassword: string, pelakuId: string) {
    const user = await this.findOne(id);

    const password = await bcrypt.hash(newPassword, 12);

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id },
        data: { password },
      }),
      this.prisma.refreshToken.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    await this.audit.catat({
      action: AuditAction.UPDATE,
      entity: 'User',
      entityId: id,
      summary: `Mereset kata sandi akun: ${user.email}`,
      userId: pelakuId,
    });

    return { message: 'Kata sandi berhasil diubah' };
  }

  async recordLogin(id: string) {
    await this.prisma.user
      .update({
        where: { id },
        data: { lastLoginAt: new Date() },
      })
      .catch(() => undefined);
  }
}
