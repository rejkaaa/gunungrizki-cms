import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  UseGuards,
  Ip,
  Param,
  Delete,
  ForbiddenException,
  Headers,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Throttle } from '@nestjs/throttler';
import { Role } from '@prisma/client';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from './guards/roles.guard';
import type { Request, Response } from 'express';

const REFRESH_COOKIE_NAME = 'gr_cms_refresh';
const REFRESH_COOKIE_PATH = '/api/auth';
const REFRESH_COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

type SameSitePolicy = 'lax' | 'strict' | 'none';

function refreshCookieOptions() {
  const configured = (process.env.AUTH_COOKIE_SAME_SITE ?? 'lax').toLowerCase();
  const sameSite: SameSitePolicy =
    configured === 'strict' || configured === 'none' ? configured : 'lax';

  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production' || sameSite === 'none',
    sameSite,
    path: REFRESH_COOKIE_PATH,
    maxAge: REFRESH_COOKIE_MAX_AGE,
  };
}

function refreshTokenFromRequest(request: Request) {
  const cookieHeader = request.headers.cookie;
  if (!cookieHeader) return null;

  for (const part of cookieHeader.split(';')) {
    const separator = part.indexOf('=');
    if (separator < 0) continue;
    if (part.slice(0, separator).trim() === REFRESH_COOKIE_NAME) {
      return part.slice(separator + 1).trim() || null;
    }
  }

  return null;
}

function validateRequestOrigin(request: Request, required: boolean) {
  const origin = request.get('origin');
  if (!origin && !required) return;

  const allowedOrigins = (
    process.env.CORS_ORIGINS ??
    'http://localhost:5173,http://localhost:3001'
  )
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);

  if (!origin || !allowedOrigins.includes(origin)) {
    throw new ForbiddenException('Origin permintaan tidak diizinkan');
  }
}

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @Throttle({ default: { limit: 5, ttl: 300000 } })
  @HttpCode(200)
  async login(
    @Body() dto: LoginDto,
    @Ip() ip: string,
    @Headers('user-agent') userAgent: string | undefined,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    validateRequestOrigin(request, false);
    const result = await this.authService.login(dto, ip, userAgent);
    response.cookie(
      REFRESH_COOKIE_NAME,
      result.refreshToken,
      refreshCookieOptions(),
    );
    return { accessToken: result.accessToken, user: result.user };
  }

  @Post('refresh')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @HttpCode(200)
  async refresh(
    @Ip() ip: string,
    @Headers('user-agent') userAgent: string | undefined,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    validateRequestOrigin(request, true);
    const refreshToken = refreshTokenFromRequest(request);
    if (!refreshToken) {
      throw new UnauthorizedException('Sesi tidak berlaku, silahkan login kembali');
    }

    const result = await this.authService.refresh(
      refreshToken,
      userAgent,
      ip,
    );
    response.cookie(
      REFRESH_COOKIE_NAME,
      result.refreshToken,
      refreshCookieOptions(),
    );
    return { accessToken: result.accessToken };
  }

  @Post('logout')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @HttpCode(200)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    validateRequestOrigin(request, true);
    const refreshToken = refreshTokenFromRequest(request);
    const { maxAge: _maxAge, ...clearOptions } = refreshCookieOptions();
    response.clearCookie(REFRESH_COOKIE_NAME, clearOptions);
    if (refreshToken) await this.authService.logout(refreshToken);
    return { message: 'Berhasil keluar' };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: any) {
    return user;
  }

  @Get('sessions')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  sessions(@CurrentUser() user: { id: string; sessionId?: string }) {
    return this.authService.daftarSesi(user.id, user.sessionId);
  }

  @Delete('sessions/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  cabutSesi(@CurrentUser('id') userId: string, @Param('id') sessionId: string) {
    return this.authService.cabutSesi(userId, sessionId);
  }
}
