import { Module } from '@nestjs/common';
import { PostsController } from './posts.controller';
import { PostsService } from './posts.service';
import { RevisionsModule } from '../revisions/revisions.module';
import { RedirectsModule } from '../redirects/redirects.module';

@Module({
  imports: [RevisionsModule, RedirectsModule],
  controllers: [PostsController],
  providers: [PostsService],
})
export class PostsModule {}
