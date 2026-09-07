import {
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

    await this.prisma.refreshToken.create({
      data: {
        tokenHash: this.hashToken(token),
        expiresAt,
        userId,
        userAgent: userAgent?.slice(0, 200),
        ipAddress,
      },
    });
    return token;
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

    //rotasi, token lama langsung dicabut
    await this.prisma.refreshToken.update({
      where: { id: tersimpan.id },
      data: { revokedAt: new Date() },
    });

    const accessToken = await this.jwtService.signAsync({
      sub: tersimpan.user.id,
      email: tersimpan.user.email,
      role: tersimpan.user.role,
    });

    const refreshToken = await this.terbitkanRefreshToken(
      tersimpan.user.id,
      userAgent,
      ipAddress,
    );
    return { accessToken, refreshToken };
  }

  async logout(token: string) {
    await this.prisma.refreshToken
      .updateMany({
        where: { tokenHash: this.hashToken(token) },
        data: { revokedAt: new Date() },
      })
      .catch(() => undefined);

    return { message: 'Berhasil keluar' };
  }

  async cabutSemuaSesi(userId: string) {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    return { message: 'Seluruh sesi dicabut' };
  }

  async daftarSesi(userId: string) {
    return this.prisma.refreshToken.findMany({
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

  async login(dto: LoginDto, ip?: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (!user || !user.isActive) {
      await this.audit.catat({
        action: AuditAction.LOGIN_FAILED,
        entity: 'Auth',
        entityId: user?.id,
        summary: user
          ? `Login ditolak, akun nonaktif: ${dto.email}`
          : `Percobaan login dengan email tak terdaftar: ${dto.email}`,
        userId: user?.id,
        ipAddress: ip,
      });

      throw new UnauthorizedException('Email atau password salah');
    }

    const passwordValid = await bcrypt.compare(dto.password, user.password);

    if (!passwordValid) {
      await this.audit.catat({
        action: AuditAction.LOGIN_FAILED,
        entity: 'Auth',
        entityId: user.id,
        summary: `Kata sandi salah untuk akun: ${user.email}`,
        userId: user.id,
        ipAddress: ip,
      });

      throw new UnauthorizedException('Email atau password salah');
    }

    await this.audit.catat({
      action: AuditAction.LOGIN,
      entity: 'Auth',
      entityId: user.id,
      summary: `Berhasil masuk: ${user.email}`,
      userId: user.id,
      ipAddress: ip,
    });

    const token = await this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
      role: user.role,
    });

    return {
      accessToken: token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }
}
