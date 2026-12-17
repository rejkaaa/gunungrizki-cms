import {
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { AuditService } from '../audit/audit.service';
import { AuditAction } from '@prisma/client';
import { createHash, randomBytes } from 'crypto';

const REFRESH_TTL_HARI = 7;

// Penguncian per akun (selain pembatas per IP): setelah MAX_GAGAL kegagalan dalam
// jendela waktu ini, login akun itu ditolak sampai kegagalan tertua keluar dari jendela.
const MAX_GAGAL = 10;
const JENDELA_KUNCI_MS = 15 * 60 * 1000;

// Hash pembanding agar waktu respons username tak dikenal sama dengan yang dikenal.
let hashPalsu: Promise<string> | null = null;
function ambilHashPalsu() {
  hashPalsu ??= bcrypt.hash('kata-sandi-palsu-untuk-pembanding', 12);
  return hashPalsu;
}

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private audit: AuditService,
  ) {}

  private hashToken(token: string) {
    return createHash('sha256').update(token).digest('hex');
  }

  private async terbitkanRefreshToken(
    userId: string,
    userAgent?: string,
    ipAddress?: string,
  ) {
    const token = randomBytes(40).toString('hex');
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + REFRESH_TTL_HARI);

    const session = await this.prisma.refreshToken.create({
      data: {
        tokenHash: this.hashToken(token),
        expiresAt,
        userId,
        userAgent: userAgent?.slice(0, 200),
        ipAddress,
      },
      select: { id: true },
    });
    return { token, sessionId: session.id };
  }

  async refresh(token: string, userAgent?: string, ipAddress?: string) {
    const tersimpan = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: this.hashToken(token) },
      include: { user: true },
    });

    if (!tersimpan || tersimpan.revokedAt || tersimpan.expiresAt < new Date()) {
      throw new UnauthorizedException(
        'Sesi tidak berlaku, silahkan login kembali',
      );
    }

    if (!tersimpan.user.isActive) {
      throw new UnauthorizedException('Akun tidak aktif');
    }

    const now = new Date();
    const refreshToken = randomBytes(40).toString('hex');
    const expiresAt = new Date(now);
    expiresAt.setDate(expiresAt.getDate() + REFRESH_TTL_HARI);

    // Konsumsi token dan buat sesi baru secara atomik agar rotasi bersamaan
    // tidak menerbitkan beberapa sesi dari refresh token yang sama.
    const session = await this.prisma.$transaction(async (tx) => {
      const consumed = await tx.refreshToken.updateMany({
        where: {
          id: tersimpan.id,
          revokedAt: null,
          expiresAt: { gt: now },
        },
        data: { revokedAt: now },
      });

      if (consumed.count !== 1) {
        throw new UnauthorizedException(
          'Sesi tidak berlaku, silahkan login kembali',
        );
      }

      return tx.refreshToken.create({
        data: {
          tokenHash: this.hashToken(refreshToken),
          expiresAt,
          userId: tersimpan.user.id,
          userAgent: userAgent?.slice(0, 200),
          ipAddress,
        },
        select: { id: true },
      });
    });

    const accessToken = await this.jwtService.signAsync({
      sub: tersimpan.user.id,
      email: tersimpan.user.email,
      role: tersimpan.user.role,
      sid: session.id,
    });

    return { accessToken, refreshToken };
  }

  async logout(token: string) {
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash: this.hashToken(token), revokedAt: null },
      data: { revokedAt: new Date() },
    });

    return { message: 'Berhasil keluar' };
  }

  async cabutSemuaSesi(userId: string) {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    return { message: 'Seluruh sesi dicabut' };
  }

  async daftarSesi(userId: string, currentSessionId?: string) {
    const sessions = await this.prisma.refreshToken.findMany({
      where: {
        userId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      select: {
        id: true,
        userAgent: true,
        ipAddress: true,
        createdAt: true,
        expiresAt: true,
        revokedAt: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
    return sessions.map((session) => ({
      ...session,
      isCurrent: session.id === currentSessionId,
    }));
  }

  async cabutSesi(userId: string, sessionId: string) {
    const sesi = await this.prisma.refreshToken.findFirst({
      where: {
        id: sessionId,
        userId,
        revokedAt: null,
      },
    });

    if (!sesi) {
      throw new NotFoundException('Sesi tidak ditemukan');
    }

    await this.prisma.refreshToken.update({
      where: { id: sessionId },
      data: { revokedAt: new Date() },
    });

    return {
      message: 'Sesi berhasil dicabut',
    };
  }

  async login(dto: LoginDto, ip?: string, userAgent?: string) {
    const username = dto.username.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { username },
    });

    if (!user || !user.isActive) {
      await bcrypt.compare(dto.password, await ambilHashPalsu());
      await this.audit.catat({
        action: AuditAction.LOGIN_FAILED,
        entity: 'Auth',
        entityId: user?.id,
        summary: user
          ? `Login ditolak, akun nonaktif: ${user.username}`
          : `Percobaan login dengan username tak terdaftar: ${username}`,
        userId: user?.id,
        ipAddress: ip,
      });

      throw new UnauthorizedException('Username atau kata sandi salah');
    }

    const gagal = await this.prisma.auditLog.count({
      where: {
        userId: user.id,
        action: AuditAction.LOGIN_FAILED,
        createdAt: { gte: new Date(Date.now() - JENDELA_KUNCI_MS) },
      },
    });
    // Percobaan yang ditolak karena terkunci sengaja tidak dicatat sebagai kegagalan baru,
    // supaya penyerang tidak bisa memperpanjang kunci tanpa batas.
    if (gagal >= MAX_GAGAL) {
      throw new HttpException(
        'Terlalu banyak percobaan masuk yang gagal. Coba lagi dalam 15 menit.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const passwordValid = await bcrypt.compare(dto.password, user.password);

    if (!passwordValid) {
      await this.audit.catat({
        action: AuditAction.LOGIN_FAILED,
        entity: 'Auth',
        entityId: user.id,
        summary: `Kata sandi salah untuk akun: ${user.username}`,
        userId: user.id,
        ipAddress: ip,
      });

      throw new UnauthorizedException('Username atau kata sandi salah');
    }

    await this.audit.catat({
      action: AuditAction.LOGIN,
      entity: 'Auth',
      entityId: user.id,
      summary: `Berhasil masuk: ${user.username}`,
      userId: user.id,
      ipAddress: ip,
    });

    const { token: refreshToken, sessionId } =
      await this.terbitkanRefreshToken(user.id, userAgent, ip);
    const token = await this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
      role: user.role,
      sid: sessionId,
    });

    return {
      accessToken: token,
      refreshToken,
      user: {
        id: user.id,
        name: user.name,
        username: user.username,
        email: user.email,
        role: user.role,
      },
    };
  }
}
