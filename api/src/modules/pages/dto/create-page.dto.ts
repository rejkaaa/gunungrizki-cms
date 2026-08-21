import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';
import { PostStatus } from '@prisma/client';

export class CreatePageDto {
  @IsString()
  @MinLength(3, { message: 'Judul minimal 3 karakter' })
  @MaxLength(200, { message: 'Judul maksimal 200 karakter' })
  title!: string;

  @IsString()
  @MinLength(10, { message: 'Isi halaman terlalu pendek' })
  content!: string;

  @IsOptional()
  @IsString()
  slug?: string;

  @IsOptional()
  @IsEnum(PostStatus, { message: 'Status harus DRAFT atau PUBLISHED' })
  status?: PostStatus;

  @IsOptional()
  @IsInt()
  order?: number;

  @IsOptional()
  @IsUUID()
  parentId?: string | null;

  @IsOptional()
  @IsUUID()
  featuredImageId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(70)
  metaTitle?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  metaDescription?: string;
}
