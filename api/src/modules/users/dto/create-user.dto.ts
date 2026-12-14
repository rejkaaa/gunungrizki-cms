import {
  Matches,
  IsEmail,
  IsEnum,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { IsStrongPassword } from '../../../common/validators/strong-password.validator';
import { Transform } from 'class-transformer';
import { Role } from '@prisma/client';

export class CreateUserDto {
  @IsString()
  @MinLength(3, { message: 'Nama minimal 3 karakter' })
  @MaxLength(100)
  name!: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsString()
  @MinLength(3, { message: 'Username minimal 3 karakter' })
  @MaxLength(32, { message: 'Username maksimal 32 karakter' })
  @Matches(/^[a-z0-9][a-z0-9._-]{1,30}[a-z0-9]$/, {
    message: 'Username hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda hubung',
  })
  username!: string;

  @IsEmail({}, { message: 'Format email tidak valid' })
  email!: string;

  @IsString()
  @IsStrongPassword()
  @MaxLength(72)
  password!: string;

  @IsEnum(Role, { message: 'Peran harus ADMIN atau EDITOR' })
  role!: Role;
}
