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
import { PagesService } from './pages.service';
import { CreatePageDto } from './dto/create-page.dto';
import { UpdatePageDto } from './dto/update-page.dto';
import { SaveStaticMenuLinkDto } from './dto/save-static-menu-link.dto';
import { SaveExternalMenuLinkDto } from './dto/save-external-menu-link.dto';
import { ReorderMenuItemsDto } from './dto/reorder-menu-items.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('pages')
export class PagesController {
  constructor(private readonly pagesService: PagesService) {}

  // --- Publik ---

  @Get('published')
  findPublishedTree() {
    return this.pagesService.findPublishedTree();
  }

  @Get('published-navigation')
  findPublishedNavigation() {
    return this.pagesService.findPublishedNavigation();
  }

  @Get('slug/:slug')
  findBySlug(@Param('slug') slug: string) {
    return this.pagesService.findBySlug(slug);
  }

  @Get('trash')
  @UseGuards(JwtAuthGuard)
  findTrash() {
    return this.pagesService.findTrash();
  }

  @Get('static-links/catalog')
  @UseGuards(JwtAuthGuard)
  getStaticMenuLinkCatalog() {
    return this.pagesService.getStaticMenuLinkCatalog();
  }

  @Post('static-links')
  @UseGuards(JwtAuthGuard)
  saveRootStaticMenuLink(
    @Body() dto: SaveStaticMenuLinkDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.pagesService.saveStaticMenuLink(null, dto, userId);
  }

  @Post(':id/static-links')
  @UseGuards(JwtAuthGuard)
  saveStaticMenuLink(
    @Param('id') id: string,
    @Body() dto: SaveStaticMenuLinkDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.pagesService.saveStaticMenuLink(id, dto, userId);
  }

  @Delete(':id/static-links/:linkId')
  @UseGuards(JwtAuthGuard)
  removeStaticMenuLink(
    @Param('id') id: string,
    @Param('linkId') linkId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.pagesService.removeStaticMenuLink(id, linkId, userId);
  }

  @Post(':id/external-links')
  @UseGuards(JwtAuthGuard)
  saveExternalMenuLink(
    @Param('id') id: string,
    @Body() dto: SaveExternalMenuLinkDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.pagesService.saveExternalMenuLink(id, dto, userId);
  }

  @Patch(':id/external-links/:linkId')
  @UseGuards(JwtAuthGuard)
  updateExternalMenuLink(
    @Param('id') id: string,
    @Param('linkId') linkId: string,
    @Body() dto: SaveExternalMenuLinkDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.pagesService.saveExternalMenuLink(id, dto, userId, linkId);
  }

  @Delete(':id/external-links/:linkId')
  @UseGuards(JwtAuthGuard)
  removeExternalMenuLink(
    @Param('id') id: string,
    @Param('linkId') linkId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.pagesService.removeExternalMenuLink(id, linkId, userId);
  }

  // --- Perlu login ---

  @Get()
  @UseGuards(JwtAuthGuard)
  findTree() {
    return this.pagesService.findTree();
  }

  @Patch('reorder')
  @UseGuards(JwtAuthGuard)
  reorderMenuItems(
    @Body() dto: ReorderMenuItemsDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.pagesService.reorderMenuItems(dto, userId);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  findOne(@Param('id') id: string) {
    return this.pagesService.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  create(@Body() dto: CreatePageDto, @CurrentUser('id') userId: string) {
    return this.pagesService.create(dto, userId);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  update(
    @Param('id') id: string,
    @Body() dto: UpdatePageDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.pagesService.update(id, dto, userId);
  }

  @Post(':id/restore')
  @UseGuards(JwtAuthGuard)
  restore(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.pagesService.restore(id, userId);
  }

  @Delete(':id/permanent')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  hapusPermanen(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.pagesService.hapusPermanen(id, userId);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  remove(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.pagesService.remove(id, userId);
  }
}
