import { PartialType } from '@nestjs/mapped-types';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { CreateDocumentDto } from './create-document.dto';

export class UpdateDocumentDto extends PartialType(CreateDocumentDto) {
  @Transform(({ value }) => (value === '' ? null : value))
  @IsOptional()
  @IsUUID()
  coverImageId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  filename?: string;
}
