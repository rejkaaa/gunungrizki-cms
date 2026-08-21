import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { Type } from 'class-transformer';
import { DocumentCategory, PostStatus } from '@prisma/client';

export class CreateDocumentDto {
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title!: string;

  @IsEnum(DocumentCategory, { message: 'Kategori dokumen tidak dikenali' })
  category!: DocumentCategory;

  @Type(() => Number)
  @IsInt()
  @Min(2000, { message: 'Tahun minimal 2000' })
  @Max(2100)
  year!: number;

  @IsOptional()
  @IsEnum(PostStatus)
  status?: PostStatus;
}
