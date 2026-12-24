import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

/** There is only ever one settings document, with the id "app". */
@Schema()
export class Settings {
  @Prop({ type: String, default: 'app' })
  _id: string;

  @Prop({ default: true })
  registrationOpen: boolean;

  @Prop({ default: 10 })
  maxUploadMb: number;

  @Prop({ default: 20 })
  maxProjectsPerPhoto: number;

  @Prop({
    default:
      'Colours are a digital preview. The real result can look different depending on lighting, your screen and the texture of the wall. Try a sample pot before you buy.',
  })
  disclaimer: string;
}

export const SettingsSchema = SchemaFactory.createForClass(Settings);
