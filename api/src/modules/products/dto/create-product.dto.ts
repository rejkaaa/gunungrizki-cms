import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  IsArray,
  ArrayMaxSize,
  Matches,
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

  @IsOptional()
  @IsString()
  @Matches(/^\d+(\.\d{1,2})?$/, {
    message: 'Suku bunga harus berupa angka maksimal 2 angka desimal',
  })
  interestRate?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  interestNote?: string | null;

  @IsOptional()
  @IsString()
  @Matches(/^\d+(\.\d{1,2})?$/, {
    message: 'Nominal minimum harus berupa angka positif',
  })
  minimumAmount?: string | null;

  @IsOptional()
  @IsString()
  @Matches(/^\d+(\.\d{1,2})?$/, {
    message: 'Biaya admin harus berupa angka positif',
  })
  adminFee?: string | null;

  @IsOptional()
  @IsInt()
  tenorMonthsMin?: number | null;

  @IsOptional()
  @IsInt()
  tenorMonthsMax?: number | null;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsString({ each: true })
  requirements?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsString({ each: true })
  benefits?: string[];
}
