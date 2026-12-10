import {
  IsBoolean,
  IsArray,
  ArrayUnique,
  IsDateString,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class SavePostDraftDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(220)
  slug?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  excerpt?: string | null;

  @IsOptional()
  @IsString()
  content?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  metaTitle?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  metaDescription?: string | null;

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsUUID('4', { each: true })
  categoryIds?: string[];

  /** Kompatibilitas untuk klien lama; kategori ini menjadi satu-satunya pilihan. */
  @IsOptional()
  @IsUUID()
  categoryId?: string | null;

  @IsOptional()
  @IsUUID()
  featuredImageId?: string | null;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  featuredImageFocalX?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  featuredImageFocalY?: number;

  @IsOptional()
  @IsUUID()
  ogImageId?: string | null;

  @IsOptional()
  @IsBoolean()
  noindex?: boolean;

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  galleryIds?: string[];
}

export class SchedulePostDto {
  @IsDateString()
  scheduledAt!: string;
}

export class BulkPostActionDto {
  @IsArray()
  @IsUUID('4', { each: true })
  ids!: string[];

  @IsIn(['PUBLISH', 'TRASH', 'RESTORE'])
  action!: 'PUBLISH' | 'TRASH' | 'RESTORE';
}
