import { AnnouncementLevel } from '@prisma/client';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CreateAnnouncementDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  title!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  summary!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  body?: string | null;

  @IsOptional()
  @IsEnum(AnnouncementLevel)
  level?: AnnouncementLevel;

  @IsOptional()
  @IsBoolean()
  showPopup?: boolean;

  @IsOptional()
  @IsBoolean()
  imageOnly?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  linkUrl?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  linkText?: string | null;

  @IsOptional()
  @IsUUID()
  imageId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  imageAlt?: string | null;

  @IsOptional()
  @IsDateString()
  startsAt?: string | null;

  @IsOptional()
  @IsDateString()
  endsAt?: string | null;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
