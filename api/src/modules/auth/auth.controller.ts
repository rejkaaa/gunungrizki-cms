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
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Throttle } from '@nestjs/throttler';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @Throttle({ default: { limit: 5, ttl: 300000 } })
  @HttpCode(200)
  login(@Body() dto: LoginDto, @Ip() ip: string) {
    return this.authService.login(dto, ip);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: any) {
    return user;
  }

  @Get('sessions')
  @UseGuards(JwtAuthGuard)
  sessions(@CurrentUser('id') userId: string) {
    return this.authService.daftarSesi(userId);
  }

  @Delete('sessions/:id')
  @UseGuards(JwtAuthGuard)
  cabutSesi(@CurrentUser('id') userId: string, @Param('id') sessionId: string) {
    return this.authService.cabutSesi(userId, sessionId);
  }
}
