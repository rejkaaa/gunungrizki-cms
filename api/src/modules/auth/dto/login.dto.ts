import { Transform } from 'class-transformer';
import { IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsString()
  @MinLength(3, { message: 'Username minimal 3 karakter' })
  @MaxLength(32, { message: 'Username maksimal 32 karakter' })
  @Matches(/^[a-z0-9][a-z0-9._-]{1,30}[a-z0-9]$/, {
    message: 'Username hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda hubung',
  })
  username: string;

  @IsString()
  @MinLength(6, { message: 'Password minimal 6 karakter' })
  password: string;
}
