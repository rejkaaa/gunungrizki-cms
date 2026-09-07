import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { PostsService } from './posts.service';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('posts')
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  // --- Publik ---

  @Get('published')
  findPublished(@Query('kategori') kategori?: string) {
    return this.postsService.findPublished(kategori);
  }

  @Get('preview/:token')
  findByPreviewToken(@Param('token') token: string) {
    return this.postsService.findByPreviewToken(token);
  }

  @Get('slug/:slug')
  findBySlug(@Param('slug') slug: string) {
    return this.postsService.findBySlug(slug);
  }

  //searchArtikel
  @Get('search')
  search(
    @Query('q') q?: string,
    @Query('kategori') kategori?: string,
    @Query('page') page?: string,
  ) {
    return this.postsService.searchPublished({
      q,
      categorySlug: kategori,
      page: page ? parseInt(page, 10) : 1,
    });
  }

  @Get('trash')
  @UseGuards(JwtAuthGuard)
  findTrash() {
    return this.postsService.findTrash();
  }

  @Get(':id/related')
  findRelated(@Param('id') id: string) {
    return this.postsService.findRelated(id);
  }
  
  @Get(':id')
  @UseGuards(JwtAuthGuard)
  findOne(@Param('id') id: string) {
    return this.postsService.findOne(id);
  }
  // perlu login

  @Get()
  @UseGuards(JwtAuthGuard)
  findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('categoryId') categoryId?: string,
  ) {
    return this.postsService.findAll(
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
      categoryId,
    );
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  create(@Body() dto: CreatePostDto, @CurrentUser('id') userId: string) {
    return this.postsService.create(dto, userId);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  update(
    @Param('id') id: string,
    @Body() dto: UpdatePostDto,
    @CurrentUser() user: { id: string; role: Role },
  ) {
    return this.postsService.update(id, dto, user.id, user.role);
  }

  @Post(':id/preview-token')
  @UseGuards(JwtAuthGuard)
  generatePreviewToken(
    @Param('id') id: string,
    @CurrentUser() user: { id: string; role: Role },
  ) {
    return this.postsService.generatePreviewToken(id, user.id, user.role);
  }

  @Delete(':id/preview-token')
  @UseGuards(JwtAuthGuard)
  revokePreviewToken(@Param('id') id: string) {
    return this.postsService.revokePreviewToken(id);
  }

  @Post(':id/restore')
  @UseGuards(JwtAuthGuard)
  restore(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.postsService.restore(id, userId);
  }

  @Delete(':id/permanent')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  hapusPermanen(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.postsService.hapusPermanen(id, userId);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.EDITOR)
  remove(
    @Param('id') id: string,
    @CurrentUser() user: { id: string; role: Role },
  ) {
    return this.postsService.remove(id, user.id, user.role);
  }
}
