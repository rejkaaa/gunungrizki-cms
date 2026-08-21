import { Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { RevisionsService } from './revisions.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller()
@UseGuards(JwtAuthGuard)
export class RevisionsController {
  constructor(private readonly revisionsService: RevisionsService) {}

  @Get('posts/:postId/revisions')
  findByPost(@Param('postId') postId: string) {
    return this.revisionsService.findByPost(postId);
  }

  @Get('revisions/:id')
  findOne(@Param('id') id: string) {
    return this.revisionsService.findOne(id);
  }

  @Post('revisions/:id/restore')
  restore(
    @Param('id') id: string,
    @CurrentUser() user: { id: string; role: Role },
  ) {
    return this.revisionsService.restore(id, user.id, user.role);
  }
}
