import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsMongoId,
  IsNumber,
  IsOptional,
  Matches,
  Max,
  MaxLength,
  Min,
  registerDecorator,
  ValidateIf,
  ValidateNested,
  type ValidationArguments,
} from 'class-validator';
import type { Types } from 'mongoose';
import { PersonDto } from '../activity/activity.dto.js';
import { type Finish, FINISHES } from '../colors/color.schema.js';
import { HexColor, Text } from '../common/validation.js';
import {
  PATTERN_SHAPES,
  type PatternShape,
} from '../patterns/pattern.schema.js';
import {
  PAINT_TYPES,
  type PaintType,
  type ProjectDocument,
  STEP_KINDS,
  STEP_MODES,
  type StepKind,
  type StepMode,
} from './project.schema.js';

/** Points come in pairs, and a polygon needs at least three corners. */
const IsPointList = () => (target: object, propertyName: string) =>
  registerDecorator({
    name: 'isPointList',
    target: target.constructor,
    propertyName,
    options: {
      message:
        'points must be x, y pairs, with at least three corners for a polygon',
    },
    validator: {
      validate(value: unknown, args?: ValidationArguments) {
        const step = args?.object as SelectionStepDto;
        return (
          Array.isArray(value) &&
          value.length % 2 === 0 &&
          value.length >= (step.kind === 'polygon' ? 6 : 2)
        );
      },
    },
  });

export class SelectionStepDto {
  @ApiProperty({ enum: STEP_KINDS })
  @IsIn(STEP_KINDS)
  kind: StepKind;

  @ApiProperty({ enum: STEP_MODES })
  @IsIn(STEP_MODES)
  mode: StepMode;

  /** Needed for brush strokes. */
  @ValidateIf((step: SelectionStepDto) => step.kind === 'brush')
  @IsNumber()
  @Min(0.001)
  @Max(1)
  size?: number;

  @IsArray()
  @ArrayMaxSize(8000)
  @IsPointList()
  @IsNumber({}, { each: true })
  // A stroke may run a little over the edge of the photo.
  @Min(-0.5, { each: true })
  @Max(1.5, { each: true })
  points: number[];
}

export class PaintDto {
  @ApiProperty({ enum: PAINT_TYPES })
  @IsIn(PAINT_TYPES)
  type: PaintType;

  @HexColor()
  color1: string;

  @HexColor()
  color2: string;

  @IsOptional()
  @IsMongoId()
  colorId?: string;

  @IsOptional()
  @IsMongoId()
  patternId?: string;

  @ApiProperty({ enum: PATTERN_SHAPES })
  @IsIn(PATTERN_SHAPES)
  shape: PatternShape;

  @ApiProperty({ enum: FINISHES })
  @IsIn(FINISHES)
  finish: Finish;

  @IsNumber()
  @Min(0)
  @Max(1)
  opacity: number;

  /** 1 is normal, lower is darker, higher is lighter. */
  @IsNumber()
  @Min(0.5)
  @Max(1.5)
  brightness: number;

  @IsNumber()
  @Min(0.2)
  @Max(5)
  scale: number;

  @IsNumber()
  @Min(-90)
  @Max(90)
  angle: number;

  @IsNumber()
  @Min(0)
  @Max(1)
  split: number;
}

export class WallDto {
  @Text(40)
  name: string;

  @IsArray()
  @ArrayMaxSize(500)
  @ValidateNested({ each: true })
  @Type(() => SelectionStepDto)
  steps: SelectionStepDto[];

  @ValidateNested()
  @Type(() => PaintDto)
  @IsObjectValue()
  paint: PaintDto;
}

/** ValidateNested skips a missing value, so this makes the value required. */
function IsObjectValue() {
  return (target: object, propertyName: string) =>
    registerDecorator({
      name: 'isObjectValue',
      target: target.constructor,
      propertyName,
      options: { message: `${propertyName} is required` },
      validator: {
        validate: (value: unknown) =>
          typeof value === 'object' && value !== null && !Array.isArray(value),
      },
    });
}

export class SaveProjectDto {
  @Text(80)
  name: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(12)
  @ValidateNested({ each: true })
  @Type(() => WallDto)
  walls: WallDto[];

  /** A small JPEG preview as a data URL, made by the browser. */
  @MaxLength(200_000)
  @Matches(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/, {
    message: 'thumbnail must be a JPEG data URL',
  })
  thumbnail: string;
}

export class CreateProjectDto extends SaveProjectDto {
  @IsMongoId()
  photoId: string;
}

export class WallSummaryDto {
  name: string;
  paint: PaintDto;
}

/** A project in a list. Wall outlines are left out because they can be large. */
export class ProjectSummaryDto {
  id: string;
  photoId: string;
  name: string;
  walls: WallSummaryDto[];
  thumbnail: string;
  createdAt: Date;
  updatedAt: Date;
}

export class ProjectDto {
  id: string;
  photoId: string;
  name: string;
  walls: WallDto[];
  thumbnail: string;
  createdAt: Date;
  updatedAt: Date;
}

export class AdminProjectDto extends ProjectSummaryDto {
  owner: PersonDto | null;
}

export class AdminProjectPageDto {
  items: AdminProjectDto[];
  total: number;
  page: number;
  pageSize: number;
}

type StoredPaint = ProjectDocument['walls'][number]['paint'];

function toPaintDto(paint: StoredPaint): PaintDto {
  return {
    type: paint.type,
    color1: paint.color1,
    color2: paint.color2,
    colorId: paint.colorId?.toString(),
    patternId: paint.patternId?.toString(),
    shape: paint.shape,
    finish: paint.finish,
    opacity: paint.opacity,
    brightness: paint.brightness,
    scale: paint.scale,
    angle: paint.angle,
    split: paint.split,
  };
}

const base = (project: Omit<ProjectDocument, 'owner'>) => ({
  id: (project._id as Types.ObjectId).toString(),
  photoId: project.photo.toString(),
  name: project.name,
  thumbnail: project.thumbnail,
  createdAt: project.createdAt,
  updatedAt: project.updatedAt,
});

export const toProjectSummary = (
  project: Omit<ProjectDocument, 'owner'>,
): ProjectSummaryDto => ({
  ...base(project),
  walls: project.walls.map((w) => ({
    name: w.name,
    paint: toPaintDto(w.paint),
  })),
});

export const toProjectDto = (project: ProjectDocument): ProjectDto => ({
  ...base(project),
  walls: project.walls.map((w) => ({
    name: w.name,
    paint: toPaintDto(w.paint),
    steps: w.steps.map((s) => ({
      kind: s.kind,
      mode: s.mode,
      size: s.size,
      points: [...s.points],
    })),
  })),
});
