import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import { Role } from '@prisma/client';
import { SLidersService } from './sliders.service';
import { CreateSliderDto } from './dto/create-slider.dto';
import { UpdateSliderDto } from './dto/update-slider.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('Sliders')
export class SlidersController {
  constructor(private readonly slidersService: SLidersService) {}

  @Get('active')
  findActive() {
    return this.slidersService.findActive();
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  findAll() {
    return this.slidersService.findAll();
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  create(@Body() dto: CreateSliderDto, @CurrentUser('id') userId: string) {
    return this.slidersService.create(dto, userId);
  }

  @Patch('reorder')
  @UseGuards(JwtAuthGuard)
  reorder(@Body('ids') ids: string[], @CurrentUser('id') userId: string) {
    return this.slidersService.reorder(ids, userId);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateSliderDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.slidersService.update(id, dto, userId);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  remove(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.slidersService.remove(id, userId);
  }
}
