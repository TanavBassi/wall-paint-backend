import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { type HydratedDocument, SchemaTypes, type Types } from 'mongoose';

/** One visit to the app. It grows each time the open page says "still here". */
@Schema()
export class VisitSession {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: true })
  user: Types.ObjectId;

  @Prop({ type: Date, required: true })
  startedAt: Date;

  @Prop({ type: Date, required: true })
  lastSeenAt: Date;

  @Prop({ type: Number, default: 0 })
  activeSeconds: number;
}

export type VisitSessionDocument = HydratedDocument<VisitSession>;
export const VisitSessionSchema = SchemaFactory.createForClass(VisitSession);
VisitSessionSchema.index({ user: 1, startedAt: -1 });
