import { IsIn, IsInt, IsOptional, IsString, MaxLength } from 'class-validator';
import { STATIC_MENU_LINK_KEYS } from '../static-menu-links';
import type { StaticMenuLinkKey } from '../static-menu-links';

export class SaveStaticMenuLinkDto {
  @IsIn([...STATIC_MENU_LINK_KEYS])
  key!: StaticMenuLinkKey;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  label?: string | null;

  @IsOptional()
  @IsInt()
  order?: number;
}
