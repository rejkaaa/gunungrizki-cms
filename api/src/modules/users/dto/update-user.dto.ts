import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Role } from '@prisma/client';

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsString()
  @MinLength(3, { message: 'Username minimal 3 karakter' })
  @MaxLength(32, { message: 'Username maksimal 32 karakter' })
  @Matches(/^[a-z0-9][a-z0-9._-]{1,30}[a-z0-9]$/, {
    message: 'Username hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda hubung',
  })
  username?: string;

  @IsOptional()
  @IsEnum(Role)
  role?: Role;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
