import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { type HydratedDocument, SchemaTypes, type Types } from 'mongoose';

export const ROLES = ['user', 'admin'] as const;
export type Role = (typeof ROLES)[number];

@Schema({ timestamps: true })
export class User {
  @Prop({ type: String, required: true })
  name: string;

  @Prop({ type: String, required: true, unique: true })
  email: string;

  /** The scrambled password. `select: false` keeps it out of every normal query. */
  @Prop({ type: String, required: true, select: false })
  passwordHash: string;

  @Prop({ type: String, enum: ROLES, default: 'user' })
  role: Role;

  /** An admin can block an account by setting this to false. */
  @Prop({ type: Boolean, default: true })
  active: boolean;

  @Prop({ type: [{ type: SchemaTypes.ObjectId, ref: 'Color' }], default: [] })
  favoriteColors: Types.ObjectId[];

  @Prop({ type: [{ type: SchemaTypes.ObjectId, ref: 'Pattern' }], default: [] })
  favoritePatterns: Types.ObjectId[];

  @Prop({ type: Date })
  lastLoginAt?: Date;

  createdAt: Date;
}

export type UserDocument = HydratedDocument<User>;
export const UserSchema = SchemaFactory.createForClass(User);
