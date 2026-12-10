import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class UpdateSiteSettingsDto {
  @IsOptional()
  @IsUUID()
  defaultOgImageId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  siteDescription?: string | null;
}
