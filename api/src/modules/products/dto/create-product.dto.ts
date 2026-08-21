import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';
import { PostStatus, ProductType } from '@prisma/client';

export class CreateProductDto {
  @IsEnum(ProductType, {
    message: 'Jenis produk harus TABUNGAN, DEPOSITO, atau KREDIT',
  })
  type!: ProductType;

  @IsString()
  @MinLength(3, { message: 'Nama produk minimal 3 karakter' })
  @MaxLength(150)
  name!: string;

  @IsString()
  @MinLength(10, { message: 'Deskripsi produk terlalu pendek' })
  content!: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  summary?: string;

  @IsOptional()
  @IsString()
  slug?: string;

  @IsOptional()
  @IsEnum(PostStatus)
  status?: PostStatus;

  @IsOptional()
  @IsInt()
  order?: number;

  @IsOptional()
  @IsUUID()
  featuredImageId?: string | null;
}
