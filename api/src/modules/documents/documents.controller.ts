import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Ip,
  MaxFileSizeValidator,
  Param,
  ParseFilePipe,
  Patch,
  Post,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { Role } from '@prisma/client';
import { DocumentsService } from './documents.service';
import { CreateDocumentDto } from './dto/create-document.dto';
import { UpdateDocumentDto } from './dto/update-document.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { MAX_PDF_SIZE } from './documents.constants';

@Controller('documents')
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Get('published')
  findPublishedByYear() {
    return this.documentsService.findPublishedByYear();
  }

  @Get('trash')
  @UseGuards(JwtAuthGuard)
  findTrash() {
    return this.documentsService.findTrash();
  }

  @Get(':id/download')
  async download(
    @Param('id') id: string,
    @Ip() ip: string,
    @Headers('user-agent') userAgent: string | undefined,
    @Res() res: Response,
  ) {
    const { path, filename } = await this.documentsService.getFilePath(id);
    void this.documentsService.catatUnduhan(id, ip, userAgent);
    return res.download(path, filename);
  }

  @Get(':id/download-stats')
  @UseGuards(JwtAuthGuard)
  statistikUnduhan(@Param('id') id: string) {
    return this.documentsService.statistikUnduhan(id);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  findAll() {
    return this.documentsService.findAll();
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('file'))
  create(
    @UploadedFile(
      new ParseFilePipe({
        validators: [new MaxFileSizeValidator({ maxSize: MAX_PDF_SIZE })],
      }),
    )
    file: Express.Multer.File,
    @Body() dto: CreateDocumentDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.documentsService.create(file, dto, userId);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateDocumentDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.documentsService.update(id, dto, userId);
  }

  @Post(':id/restore')
  @UseGuards(JwtAuthGuard)
  restore(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.documentsService.restore(id, userId);
  }

  @Delete(':id/permanent')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  hapusPermanen(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.documentsService.hapusPermanen(id, userId);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  remove(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.documentsService.remove(id, userId);
  }
}
