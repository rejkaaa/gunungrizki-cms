import { Module } from '@nestjs/common';
import { PagesController } from './pages.controller';
import { PagesService } from './pages.service';
import { RedirectsModule } from '../redirects/redirects.module';

@Module({
  imports: [RedirectsModule],
  controllers: [PagesController],
  providers: [PagesService]
})
export class PagesModule {}
