import { Module } from '@nestjs/common';
import { SlidersController } from './sliders.controller';
import { SLidersService } from './sliders.service';

@Module({
  controllers: [SlidersController],
  providers: [SLidersService],
})
export class SlidersModule {}
