import {
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  IsArray,
  IsUUID,
} from 'class-validator';
import { PostStatus } from '@prisma/client';

export class CreatePostDto {
  @IsString()
  @MinLength(5, { message: 'Judul minimal 5 karakter' })
  @MaxLength(200, { message: 'Judul maksimal 200 karakter' })
  title!: string;

  @IsString()
  @MinLength(10, { message: 'Isi artikel terlalu pendek' })
  content!: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  excerpt?: string;

  @IsOptional()
  @IsString()
  slug?: string;

  @IsOptional()
  @IsEnum(PostStatus, { message: 'Status harus DRAFT atau PUBLISHED' })
  status?: PostStatus;

  @IsOptional()
  @IsUUID()
  featuredImageId?: string;

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  galleryIds?: string[];

  @IsOptional()
  @IsUUID()
  categoryId?: string | null;
}
