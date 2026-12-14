import { IsString, Matches, MaxLength } from 'class-validator';

/**
 * Alamat di dalam situs saja. Ditolak: diawali "//" atau "/\" (bisa dibaca browser
 * sebagai domain lain), segmen "..", dan karakter di luar daftar aman.
 */
export const INTERNAL_PATH = /^(?!.*\/\.\.(?:\/|$))\/(?![/\\])[A-Za-z0-9\-._~%/]*$/;

export class CreateRedirectDto {
  @IsString()
  @MaxLength(300)
  @Matches(INTERNAL_PATH, { message: 'Alamat asal harus diawali "/" dan tanpa domain' })
  fromPath!: string;

  @IsString()
  @MaxLength(300)
  @Matches(INTERNAL_PATH, { message: 'Alamat tujuan harus diawali "/" dan tanpa domain' })
  toPath!: string;
}
