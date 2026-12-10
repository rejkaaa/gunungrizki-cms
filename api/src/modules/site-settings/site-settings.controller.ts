import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { SiteSettingsService } from './site-settings.service';
import { UpdateSiteSettingsDto } from './dto/update-site-settings.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('site-settings')
export class SiteSettingsController {
  constructor(private readonly service: SiteSettingsService) {}

  // Publik: dipakai situs web untuk metadata bawaan
  @Get()
  get() {
    return this.service.get();
  }

  @Patch()
  @UseGuards(JwtAuthGuard)
  update(
    @Body() dto: UpdateSiteSettingsDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.service.update(dto, userId);
  }
}
