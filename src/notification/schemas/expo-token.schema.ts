import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { randomUUID } from 'crypto';

@Schema({ timestamps: true })
export class ExpoToken extends Document {
  @Prop({ required: true, unique: true, default: () => randomUUID() })
  id: string = '';

  @Prop({ required: true, index: true, unique: true })
  employerId: string = '';

  @Prop({ required: true, unique: true })
  token: string = '';
}

export const ExpoTokenSchema = SchemaFactory.createForClass(ExpoToken);

ExpoTokenSchema.virtual('employer', {
  ref: 'Employer',
  localField: 'employerId',
  foreignField: 'id',
  justOne: true,
});
