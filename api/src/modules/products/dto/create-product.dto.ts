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
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  PostStatus,
  ProductCalcMethod,
  ProductRateKind,
  ProductRateUnit,
} from '@prisma/client';

const ANGKA = /^\d+(\.\d{1,2})?$/;

export class ProductSpecDto {
  @IsString()
  @MinLength(1, { message: 'Label spesifikasi tidak boleh kosong' })
  @MaxLength(80)
  label!: string;

  @IsString()
  @MinLength(1, { message: 'Isi spesifikasi tidak boleh kosong' })
  @MaxLength(300)
  value!: string;
}

export class ProductRateDto {
  @IsString()
  @Matches(ANGKA, { message: 'Batas bawah tabel bunga harus berupa angka' })
  fromValue!: string;

  @IsOptional()
  @IsString()
  @Matches(ANGKA, { message: 'Batas atas tabel bunga harus berupa angka' })
  toValue?: string | null;

  @IsString()
  @Matches(ANGKA, {
    message: 'Bunga pada tabel harus berupa angka maksimal 2 desimal',
  })
  rate!: string;
}

export class CreateProductDto {
  @IsUUID()
  categoryId!: string;

  @IsString()
  @MinLength(3, { message: 'Nama produk minimal 3 karakter' })
  @MaxLength(150)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100000)
  content?: string;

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

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => ProductSpecDto)
  specs?: ProductSpecDto[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => ProductRateDto)
  rates?: ProductRateDto[];

  @IsOptional()
  @IsEnum(ProductCalcMethod)
  calcMethod?: ProductCalcMethod | null;

  @IsOptional()
  @IsEnum(ProductRateUnit)
  rateUnit?: ProductRateUnit | null;

  @IsOptional()
  @IsEnum(ProductRateKind)
  rateKind?: ProductRateKind | null;

  @IsOptional()
  @IsString()
  @Matches(ANGKA, { message: 'Nominal maksimum harus berupa angka positif' })
  amountMax?: string | null;

  @IsOptional()
  @IsString()
  @Matches(ANGKA, { message: 'Kelipatan nominal harus berupa angka positif' })
  amountStep?: string | null;

  @IsOptional()
  @IsString()
  @Matches(ANGKA, { message: 'Nilai awal nominal harus berupa angka positif' })
  amountDefault?: string | null;

  @IsOptional()
  @IsString()
  @Matches(ANGKA, {
    message: 'Setoran bulanan minimum harus berupa angka positif',
  })
  monthlyMin?: string | null;

  @IsOptional()
  @IsString()
  @Matches(ANGKA, {
    message: 'Kelipatan setoran bulanan harus berupa angka positif',
  })
  monthlyStep?: string | null;

  @IsOptional()
  @IsString()
  @Matches(ANGKA, { message: 'Pajak bunga harus berupa angka' })
  taxRate?: string | null;

  @IsOptional()
  @IsString()
  @Matches(ANGKA, { message: 'Ambang pajak harus berupa angka positif' })
  taxThreshold?: string | null;

  @IsOptional()
  @IsString()
  @Matches(ANGKA, { message: 'Provisi harus berupa angka' })
  provisionRate?: string | null;

  @IsOptional()
  @IsString()
  @Matches(ANGKA, { message: 'Asuransi harus berupa angka' })
  insuranceRate?: string | null;
}
