import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';

export class ReorderMenuItemDto {
  @IsIn(['PAGE', 'STATIC_LINK', 'EXTERNAL_LINK'])
  kind!: 'PAGE' | 'STATIC_LINK' | 'EXTERNAL_LINK';

  @IsUUID()
  id!: string;

  @IsInt()
  @Min(1)
  order!: number;

  @IsOptional()
  @IsUUID()
  parentId?: string | null;
}

export class ReorderMenuItemsDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ReorderMenuItemDto)
  items!: ReorderMenuItemDto[];
}
