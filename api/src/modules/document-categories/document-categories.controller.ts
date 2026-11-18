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
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CreateDocumentCategoryDto } from './dto/create-document-category.dto';
import { ReorderDocumentCategoriesDto } from './dto/reorder-document-categories.dto';
import { UpdateDocumentCategoryDto } from './dto/update-document-category.dto';
import { DocumentCategoriesService } from './document-categories.service';

@Controller('document-categories')
export class DocumentCategoriesController {
  constructor(private readonly categories: DocumentCategoriesService) {}

  @Get('admin')
  @UseGuards(JwtAuthGuard)
  findAllForAdmin() {
    return this.categories.findAllForAdmin();
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  create(
    @Body() dto: CreateDocumentCategoryDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.categories.create(dto, userId);
  }

  @Patch('reorder')
  @UseGuards(JwtAuthGuard)
  reorder(
    @Body() dto: ReorderDocumentCategoriesDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.categories.reorder(dto.ids, userId);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateDocumentCategoryDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.categories.update(id, dto, userId);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  remove(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.categories.remove(id, userId);
  }
}
