import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { type HydratedDocument, SchemaTypes, Types } from 'mongoose';

export const ACTIVITY_TYPES = [
  'register',
  'login',
  'photo_uploaded',
  'photo_deleted',
  'project_saved',
  'project_updated',
  'project_deleted',
  'feedback_sent',
] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];

/** One line in the admin's activity list. Also the source of the upload and save counts. */
@Schema({ timestamps: { createdAt: true, updatedAt: false } })
export class Activity {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: true })
  user: Types.ObjectId;

  @Prop({ type: String, enum: ACTIVITY_TYPES, required: true })
  type: ActivityType;

  @Prop({ type: String, default: '' })
  detail: string;

  createdAt: Date;
}

export type ActivityDocument = HydratedDocument<Activity>;
export const ActivitySchema = SchemaFactory.createForClass(Activity);
ActivitySchema.index({ createdAt: -1 });
ActivitySchema.index({ type: 1, createdAt: -1 });
