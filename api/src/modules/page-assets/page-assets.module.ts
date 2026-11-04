import { Module } from '@nestjs/common';
import { PageAssetsController } from './page-assets.controller';
import { PageAssetsService } from './page-assets.service';

@Module({
  controllers: [PageAssetsController],
  providers: [PageAssetsService],
})
export class PageAssetsModule {}
