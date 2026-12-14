import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { RedirectsService } from './redirects.service';
import { CreateRedirectDto } from './dto/create-redirect.dto';
import { Role } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('redirects')
export class RedirectsController {
  constructor(private readonly service: RedirectsService) {}

  // Publik: dipakai situs web untuk mengalihkan alamat lama.
  @Get('public')
  listPublic() {
    return this.service.listPublic();
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  list() {
    return this.service.list();
  }

  // Pengalihan memengaruhi seluruh pengunjung situs, jadi hanya ADMIN yang boleh mengubahnya.
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  create(@Body() dto: CreateRedirectDto, @CurrentUser('id') userId: string) {
    return this.service.create(dto, userId);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  remove(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.service.remove(id, userId);
  }
}
