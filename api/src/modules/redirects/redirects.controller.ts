import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { RedirectsService } from './redirects.service';
import { CreateRedirectDto } from './dto/create-redirect.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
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

  @Post()
  @UseGuards(JwtAuthGuard)
  create(@Body() dto: CreateRedirectDto, @CurrentUser('id') userId: string) {
    return this.service.create(dto, userId);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  remove(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.service.remove(id, userId);
  }
}
