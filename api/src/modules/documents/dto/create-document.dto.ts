import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PostStatus } from '@prisma/client';

export class CreateDocumentDto {
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title!: string;

  @IsUUID()
  categoryId!: string;

  @IsOptional()
  @IsUUID()
  coverImageId?: string | null;

  @Type(() => Number)
  @IsInt()
  @Min(2000, { message: 'Tahun minimal 2000' })
  @Max(2100)
  year!: number;

  @IsOptional()
  @IsEnum(PostStatus)
  status?: PostStatus;
}
