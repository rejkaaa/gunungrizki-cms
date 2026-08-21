import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { AuditService } from '../audit/audit.service';
import { AuditAction } from '@prisma/client';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private audit: AuditService,
  ) {}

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
