import { IsString, Matches, MaxLength } from 'class-validator';

const PATH = /^\/[A-Za-z0-9\-._~%/]*$/;

export class CreateRedirectDto {
  @IsString()
  @MaxLength(300)
  @Matches(PATH, { message: 'Alamat asal harus diawali "/" dan tanpa domain' })
  fromPath!: string;

  @IsString()
  @MaxLength(300)
  @Matches(PATH, { message: 'Alamat tujuan harus diawali "/" dan tanpa domain' })
  toPath!: string;
}
