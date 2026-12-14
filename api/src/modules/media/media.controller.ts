import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseFilePipe,
  Patch,
  Post,
  Query,
  Res,
  StreamableFile,
  UploadedFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
  BadRequestException,
  MaxFileSizeValidator,
} from '@nestjs/common';
import { positiveInt, searchTerm } from '../../common/utils/query.util';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { Role } from '@prisma/client';
import { MediaService } from './media.service';
import { UpdateMediaDto } from './dto/update-media.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UploadConcurrencyGuard } from '../../common/guards/upload-concurrency.guard';
import { MAX_FILE_SIZE } from './media.constants';
import { createReadStream } from 'fs';
import type { Response } from 'express';

@Controller('media')
@UseGuards(JwtAuthGuard)
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  // ── Unggah SATU berkas — dipakai FeaturedImagePicker, GalleryPicker, dll.
  // Jangan diubah. Field-nya bernama "file".
  @Post('upload')
  @UseGuards(UploadConcurrencyGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_FILE_SIZE, files: 1, fields: 1, parts: 2 },
    }),
  )
  upload(
    @UploadedFile(
      new ParseFilePipe({
        validators: [new MaxFileSizeValidator({ maxSize: MAX_FILE_SIZE })],
      }),
    )
    file: Express.Multer.File,
    @CurrentUser('id') userId: string,
    @Body('alt') alt?: string,
  ) {
    return this.mediaService.upload(file, userId, alt);
  }

  // ── Unggah BANYAK berkas sekaligus. Field-nya bernama "files".
  // Maksimal 5 berkas per permintaan (UI mengirim satu per satu); sisanya ditolak.
  @Post('upload-multiple')
  @UseGuards(UploadConcurrencyGuard)
  @UseInterceptors(
    FilesInterceptor('files', 5, {
      limits: {
        fileSize: MAX_FILE_SIZE,
        files: 5,
        fields: 1,
        parts: 6,
        fieldSize: 1024,
      },
    }),
  )
  async uploadMany(
    @UploadedFiles() files: Express.Multer.File[],
    @CurrentUser('id') userId: string,
  ) {
    if (!files || files.length === 0) {
      throw new BadRequestException('Tidak ada berkas yang dikirim');
    }

    const berhasil: any[] = [];
    const gagal: { filename: string; alasan: string }[] = [];

    // Berurutan, bukan Promise.all — lihat penjelasan di bawah.
    for (const file of files) {
      if (file.size > MAX_FILE_SIZE) {
        gagal.push({
          filename: file.originalname,
          alasan: `Ukuran melebihi ${Math.round(MAX_FILE_SIZE / 1024 / 1024)} MB`,
        });
        continue;
      }

      try {
        berhasil.push(await this.mediaService.upload(file, userId));
      } catch (err: any) {
        gagal.push({
          filename: file.originalname,
          alasan: err?.message ?? 'Gagal diproses',
        });
      }
    }

    return { berhasil, gagal };
  }

  @Get()
  findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
  ) {
    return this.mediaService.findAll(
      positiveInt(page, 1),
      positiveInt(limit, 24, 100),
      searchTerm(search),
    );
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.mediaService.findOne(id);
  }

  @Get(':id/usage')
  getUsage(@Param('id') id: string) {
    return this.mediaService.getUsage(id);
  }

  @Get(':id/original')
  async getOriginal(
    @Param('id') id: string,
    @Res({ passthrough: true }) response: Response,
  ) {
    const original = await this.mediaService.getOriginalPath(id);
    response.setHeader(
      'Content-Disposition',
      `attachment; filename*=UTF-8''${encodeURIComponent(original.filename)}`,
    );
    response.setHeader('Content-Type', 'application/octet-stream');
    return new StreamableFile(createReadStream(original.path));
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateMediaDto) {
    return this.mediaService.updateMetadata(id, dto);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  remove(@Param('id') id: string, @Query('paksa') paksa?: string) {
    return this.mediaService.remove(id, paksa === 'true');
  }
}
