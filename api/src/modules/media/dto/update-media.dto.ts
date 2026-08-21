import { IsString, MaxLength } from 'class-validator';

export class UpdateMediaDto {
  @IsString()
  @MaxLength(200)
  alt!: string;
}
