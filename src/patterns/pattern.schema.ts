import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { HydratedDocument } from 'mongoose';

/** Shapes the website draws itself, plus "image" for a picture the admin uploads. */
export const PATTERN_SHAPES = [
  'stripes',
  'checks',
  'diamonds',
  'dots',
  'chevron',
  'image',
] as const;
export type PatternShape = (typeof PATTERN_SHAPES)[number];

@Schema({ timestamps: true })
export class Pattern {
  @Prop({ type: String, required: true, unique: true })
  name: string;

  @Prop({ type: String, default: '' })
  description: string;

  /** For example "Geometric" or "Floral". */
  @Prop({ type: String, required: true })
  category: string;

  @Prop({ type: String, enum: PATTERN_SHAPES, required: true })
  shape: PatternShape;

  @Prop({ type: String, required: true })
  color1: string;

  @Prop({ type: String, required: true })
  color2: string;

  /** Starting size on the wall. 1 is normal, 2 is twice as large. */
  @Prop({ type: Number, default: 1 })
  scale: number;

  @Prop({ type: Boolean, default: true })
  active: boolean;

  @Prop({ type: String })
  imageKey?: string;

  @Prop({ type: String })
  imageMimeType?: string;
}

export type PatternDocument = HydratedDocument<Pattern>;
export const PatternSchema = SchemaFactory.createForClass(Pattern);
