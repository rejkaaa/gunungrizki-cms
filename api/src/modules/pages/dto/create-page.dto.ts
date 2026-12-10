import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { HeaderMenuPosition, PostStatus } from '@prisma/client';

export class CreatePageDto {
  @IsString()
  @MinLength(3, { message: 'Judul minimal 3 karakter' })
  @MaxLength(200, { message: 'Judul maksimal 200 karakter' })
  title!: string;

  @IsString()
  @IsOptional()
  @MaxLength(200000)
  content?: string;

  @IsOptional()
  @IsObject()
  layoutData?: Record<string, unknown>;

  @IsOptional()
  @IsString()
  slug?: string;

  @IsOptional()
  @IsEnum(PostStatus, { message: 'Status harus DRAFT atau PUBLISHED' })
  status?: PostStatus;

  @IsOptional()
  @IsBoolean()
  isMenuGroup?: boolean;

  @IsOptional()
  @IsEnum(HeaderMenuPosition)
  headerPosition?: HeaderMenuPosition;

  @IsOptional()
  @IsInt()
  @Min(1)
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

  @IsOptional()
  @IsUUID()
  ogImageId?: string | null;

  @IsOptional()
  @IsBoolean()
  noindex?: boolean;
}
