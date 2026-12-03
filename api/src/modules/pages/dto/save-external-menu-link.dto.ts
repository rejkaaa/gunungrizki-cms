import { IsInt, IsOptional, IsString, IsUrl, MaxLength, Min, MinLength } from 'class-validator';

export class SaveExternalMenuLinkDto {
  @IsString()
  @MinLength(1, { message: 'Judul tautan wajib diisi' })
  @MaxLength(100, { message: 'Judul tautan maksimal 100 karakter' })
  label!: string;

  @IsString()
  @MaxLength(2048, { message: 'URL maksimal 2048 karakter' })
  @IsUrl(
    { protocols: ['http', 'https'], require_protocol: true },
    { message: 'Gunakan URL website yang diawali http:// atau https://' },
  )
  href!: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  order?: number;
}
