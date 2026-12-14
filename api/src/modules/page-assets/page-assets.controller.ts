import {
  Controller,
  Get,
  MaxFileSizeValidator,
  Param,
  ParseFilePipe,
  Post,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UploadConcurrencyGuard } from '../../common/guards/upload-concurrency.guard';
import { MAX_PAGE_PDF_SIZE } from './page-assets.constants';
import { PageAssetsService } from './page-assets.service';

@Controller('page-assets')
export class PageAssetsController {
  constructor(private readonly pageAssetsService: PageAssetsService) {}

  @Get('pdf')
  @UseGuards(JwtAuthGuard)
  findPdfs() {
    return this.pageAssetsService.findPdfs();
  }

  @Post('pdf')
  @UseGuards(JwtAuthGuard, UploadConcurrencyGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: MAX_PAGE_PDF_SIZE,
        files: 1,
        fields: 0,
        parts: 1,
      },
    }),
  )
  uploadPdf(
    @UploadedFile(
      new ParseFilePipe({
        validators: [new MaxFileSizeValidator({ maxSize: MAX_PAGE_PDF_SIZE })],
      }),
    )
    file: Express.Multer.File,
    @CurrentUser('id') userId: string,
  ) {
    return this.pageAssetsService.uploadPdf(file, userId);
  }

  @Get('pdf/:id/preview')
  async previewPdf(@Param('id') id: string, @Res() response: Response) {
    const { asset, filePath } = await this.pageAssetsService.getPdf(id);
    this.setPdfHeaders(response, asset.filename, 'inline');
    return response.sendFile(filePath);
  }

  @Get('pdf/:id/download')
  async downloadPdf(@Param('id') id: string, @Res() response: Response) {
    const { asset, filePath } = await this.pageAssetsService.getPdf(id);
    this.setPdfHeaders(response, asset.filename, 'attachment');
    return response.sendFile(filePath);
  }

  private setPdfHeaders(
    response: Response,
    filename: string,
    disposition: 'inline' | 'attachment',
  ) {
    const frameOrigins = (
      process.env.CORS_ORIGINS ??
      'http://localhost:5173,http://localhost:3001'
    )
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean);
    const safeFilename = encodeURIComponent(filename).replace(
      /['()*!]/g,
      (character) =>
        '%' + character.charCodeAt(0).toString(16).toUpperCase(),
    );

    response.removeHeader('X-Frame-Options');
    response.setHeader(
      'Content-Security-Policy',
      "frame-ancestors 'self' " + frameOrigins.join(' '),
    );
    response.setHeader('Content-Type', 'application/pdf');
    response.setHeader(
      'Content-Disposition',
      disposition + "; filename*=UTF-8''" + safeFilename,
    );
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  }
}
