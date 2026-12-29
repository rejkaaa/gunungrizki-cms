import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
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
import { positiveInt, searchTerm } from '../../common/utils/query.util';
import {
  BulkPostActionDto,
  SavePostDraftDto,
  SchedulePostDto,
} from './dto/save-post-draft.dto';

@Controller('posts')
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  // --- Publik ---

  @Get('published')
  findPublished(@Query('kategori') kategori?: string) {
    return this.postsService.findPublished(kategori);
  }

  @Get('published-summary')
  findPublishedSummary(@Query('kategori') kategori?: string) {
    return this.postsService.findPublishedSummary(kategori);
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
    @Query('limit') limit?: string,
    @Query('firstPageSize') firstPageSize?: string,
  ) {
    const parsedLimit = Number.parseInt(limit ?? '', 10);
    const parsedFirstPageSize = Number.parseInt(firstPageSize ?? '', 10);
    return this.postsService.searchPublished({
      q: searchTerm(q),
      categorySlug: kategori,
      page: positiveInt(page, 1),
      limit:
        Number.isFinite(parsedLimit) && parsedLimit > 0
          ? Math.min(parsedLimit, 50)
          : undefined,
      firstPageSize:
        Number.isFinite(parsedFirstPageSize) && parsedFirstPageSize > 0
          ? parsedFirstPageSize
          : undefined,
    });
  }

  @Get('trash')
  @UseGuards(JwtAuthGuard)
  findTrash(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('q') search?: string,
    @Query('categoryId') categoryId?: string,
  ) {
    return this.postsService.findTrash(
      positiveInt(page, 1),
      positiveInt(limit, 20, 100),
      searchTerm(search),
      categoryId,
    );
  }

  @Get('admin')
  @UseGuards(JwtAuthGuard)
  findAdminList(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('categoryId') categoryId?: string,
    @Query('q') search?: string,
    @Query('view') view?: string,
    @Query('year') year?: string,
    @Query('sort') sort?: string,
  ) {
    const parsedYear = year === undefined || year === '' ? undefined : Number(year);
    if (
      parsedYear !== undefined &&
      (!/^\d{4}$/.test(year ?? '') || !Number.isInteger(parsedYear) || parsedYear < 1900 || parsedYear > 9999)
    ) {
      throw new BadRequestException('Tahun terbit tidak valid');
    }
    const parsedSort = sort ?? 'UPDATED_DESC';
    if (!['UPDATED_DESC', 'PUBLISHED_DESC', 'PUBLISHED_ASC'].includes(parsedSort)) {
      throw new BadRequestException('Urutan artikel tidak valid');
    }

    return this.postsService.findAll(
      positiveInt(page, 1),
      positiveInt(limit, 20, 100),
      categoryId,
      searchTerm(search),
      view,
      parsedYear,
      parsedSort,
    );
  }

  @Post('working-drafts')
  @UseGuards(JwtAuthGuard)
  createWorkingDraft(@CurrentUser('id') userId: string) {
    return this.postsService.createWorkingDraft(userId);
  }

  @Post('bulk')
  @UseGuards(JwtAuthGuard)
  bulkAction(@Body() dto: BulkPostActionDto, @CurrentUser('id') userId: string) {
    return this.postsService.bulkAction(dto, userId);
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
      positiveInt(page, 1),
      positiveInt(limit, 10, 100),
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

  @Put(':id/draft')
  @UseGuards(JwtAuthGuard)
  saveWorkingDraft(
    @Param('id') id: string,
    @Body() dto: SavePostDraftDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.postsService.saveWorkingDraft(id, dto, userId);
  }

  @Post(':id/publish')
  @UseGuards(JwtAuthGuard)
  publishWorkingDraft(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.postsService.publishWorkingDraft(id, userId);
  }

  @Post(':id/schedule')
  @UseGuards(JwtAuthGuard)
  scheduleWorkingDraft(
    @Param('id') id: string,
    @Body() dto: SchedulePostDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.postsService.scheduleWorkingDraft(id, dto.scheduledAt, userId);
  }

  @Delete(':id/schedule')
  @UseGuards(JwtAuthGuard)
  cancelWorkingDraftSchedule(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.postsService.cancelWorkingDraftSchedule(id, userId);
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
