import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { type HydratedDocument, SchemaTypes, type Types } from 'mongoose';
import { type Finish, FINISHES } from '../colors/color.schema.js';
import {
  PATTERN_SHAPES,
  type PatternShape,
} from '../patterns/pattern.schema.js';

export const PAINT_TYPES = ['solid', 'dual', 'pattern'] as const;
export type PaintType = (typeof PAINT_TYPES)[number];
export const STEP_KINDS = ['brush', 'polygon'] as const;
export type StepKind = (typeof STEP_KINDS)[number];
export const STEP_MODES = ['add', 'erase'] as const;
export type StepMode = (typeof STEP_MODES)[number];

/**
 * One brush stroke or polygon. Points are x, y, x, y... as fractions of the photo's
 * width and height (0 to 1), so a selection fits the photo at any size on screen.
 */
@Schema({ _id: false })
export class SelectionStep {
  @Prop({ type: String, enum: STEP_KINDS, required: true })
  kind: StepKind;

  @Prop({ type: String, enum: STEP_MODES, required: true })
  mode: StepMode;

  /** Brush width as a fraction of the photo's width. */
  @Prop({ type: Number })
  size?: number;

  @Prop({ type: [Number], required: true })
  points: number[];
}
const SelectionStepSchema = SchemaFactory.createForClass(SelectionStep);

@Schema({ _id: false })
export class Paint {
  @Prop({ type: String, enum: PAINT_TYPES, required: true })
  type: PaintType;

  @Prop({ type: String, required: true })
  color1: string;

  @Prop({ type: String, required: true })
  color2: string;

  /** The catalogue colour that was picked, if it was not a custom one. */
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Color' })
  colorId?: Types.ObjectId;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Pattern' })
  patternId?: Types.ObjectId;

  @Prop({ type: String, enum: PATTERN_SHAPES, required: true })
  shape: PatternShape;

  @Prop({ type: String, enum: FINISHES, required: true })
  finish: Finish;

  @Prop({ type: Number, required: true })
  opacity: number;

  @Prop({ type: Number, required: true })
  brightness: number;

  @Prop({ type: Number, required: true })
  scale: number;

  @Prop({ type: Number, required: true })
  angle: number;

  /** Dual-tone only: how far down the wall the second colour starts. */
  @Prop({ type: Number, required: true })
  split: number;
}
const PaintSchema = SchemaFactory.createForClass(Paint);

@Schema({ _id: false })
export class Wall {
  @Prop({ type: String, required: true })
  name: string;

  @Prop({ type: [SelectionStepSchema], default: [] })
  steps: SelectionStep[];

  @Prop({ type: PaintSchema, required: true })
  paint: Paint;
}
const WallSchema = SchemaFactory.createForClass(Wall);

/** A saved design: one photo, its marked walls and the paint on each. */
@Schema({ timestamps: true })
export class Project {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: true })
  owner: Types.ObjectId;

  @Prop({
    type: SchemaTypes.ObjectId,
    ref: 'Photo',
    required: true,
    index: true,
  })
  photo: Types.ObjectId;

  @Prop({ type: String, required: true })
  name: string;

  @Prop({ type: [WallSchema], required: true })
  walls: Wall[];

  /** A small JPEG preview, stored as a data URL. */
  @Prop({ type: String, required: true })
  thumbnail: string;

  createdAt: Date;
  updatedAt: Date;
}

export type ProjectDocument = HydratedDocument<Project>;
export const ProjectSchema = SchemaFactory.createForClass(Project);
ProjectSchema.index({ owner: 1, updatedAt: -1 });
