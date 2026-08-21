import { Module } from '@nestjs/common';
import { PostsController } from './posts.controller';
import { PostsService } from './posts.service';
import { RevisionsModule } from '../revisions/revisions.module';

@Module({
  imports: [RevisionsModule],
  controllers: [PostsController],
  providers: [PostsService],
})
export class PostsModule {}
