import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsIn,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { HexColor, Text } from '../common/validation.js';
import { type ColorDocument, type Finish, FINISHES } from './color.schema.js';

export class ShadeDto {
  @Text(60)
  name: string;

  @HexColor()
  hex: string;
}

export class SaveColorDto {
  @Text(60)
  name: string;

  @HexColor()
  hex: string;

  @IsString()
  @MaxLength(60)
  brand: string = '';

  @ApiProperty({ enum: FINISHES, isArray: true })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique()
  @IsIn(FINISHES, { each: true })
  finishes: Finish[] = ['matte'];

  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @MaxLength(30, { each: true })
  tags: string[] = [];

  @IsArray()
  @ArrayMaxSize(12)
  @ValidateNested({ each: true })
  @Type(() => ShadeDto)
  shades: ShadeDto[] = [];

  @IsBoolean()
  active: boolean = true;
}

export class ColorDto extends SaveColorDto {
  id: string;

  static from(color: ColorDocument): ColorDto {
    const { name, hex, brand, finishes, tags, active } = color;
    return {
      id: color.id as string,
      name,
      hex,
      brand,
      finishes,
      tags,
      shades: color.shades.map((s) => ({ name: s.name, hex: s.hex })),
      active,
    };
  }
}
