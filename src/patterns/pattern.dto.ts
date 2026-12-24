import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsIn,
  IsNumber,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { HexColor, Text } from '../common/validation.js';
import {
  PATTERN_SHAPES,
  type PatternDocument,
  type PatternShape,
} from './pattern.schema.js';

export class SavePatternDto {
  @Text(60)
  name: string;

  @IsString()
  @MaxLength(300)
  description: string = '';

  @Text(40)
  category: string;

  @ApiProperty({ enum: PATTERN_SHAPES })
  @IsIn(PATTERN_SHAPES)
  shape: PatternShape;

  @HexColor()
  color1: string;

  @HexColor()
  color2: string;

  @IsNumber()
  @Min(0.2)
  @Max(5)
  scale: number = 1;

  @IsBoolean()
  active: boolean = true;
}

export class PatternDto extends SavePatternDto {
  id: string;
  /** Where to load the picture from, relative to the server's address. Only for the "image" shape. */
  imageUrl: string | null;

  static from(pattern: PatternDocument): PatternDto {
    const {
      name,
      description,
      category,
      shape,
      color1,
      color2,
      scale,
      active,
      imageKey,
    } = pattern;
    const id = pattern.id as string;
    // The key changes with every new picture, so browsers may keep each address forever.
    const imageUrl = imageKey
      ? `/api/patterns/${id}/image?v=${encodeURIComponent(imageKey)}`
      : null;
    return {
      id,
      name,
      description,
      category,
      shape,
      color1,
      color2,
      scale,
      active,
      imageUrl,
    };
  }
}
