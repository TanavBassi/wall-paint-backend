import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { HydratedDocument } from 'mongoose';

export const FINISHES = ['matte', 'satin', 'glossy'] as const;
export type Finish = (typeof FINISHES)[number];

@Schema({ _id: false })
export class Shade {
  @Prop({ type: String, required: true })
  name: string;

  @Prop({ type: String, required: true })
  hex: string;
}
const ShadeSchema = SchemaFactory.createForClass(Shade);

@Schema({ timestamps: true })
export class Color {
  @Prop({ type: String, required: true, unique: true })
  name: string;

  @Prop({ type: String, required: true })
  hex: string;

  @Prop({ type: String, default: '' })
  brand: string;

  @Prop({ type: [String], enum: FINISHES, default: ['matte'] })
  finishes: Finish[];

  /** For example "Living Room" or "Accent". */
  @Prop({ type: [String], default: [] })
  tags: string[];

  @Prop({ type: [ShadeSchema], default: [] })
  shades: Shade[];

  /** Hidden colours stay in the database but users cannot pick them. */
  @Prop({ type: Boolean, default: true })
  active: boolean;
}

export type ColorDocument = HydratedDocument<Color>;
export const ColorSchema = SchemaFactory.createForClass(Color);
