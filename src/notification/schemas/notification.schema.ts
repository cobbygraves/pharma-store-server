import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { randomUUID } from 'crypto';

@Schema({ timestamps: true, toJSON: { virtuals: true } })
export class Notification extends Document {
  @Prop({ required: true, unique: true, default: () => randomUUID() })
  id: string = '';

  @Prop({ required: true })
  employerId: string = '';

  @Prop({ required: true })
  title: string = '';

  @Prop({ required: true })
  message: string = '';

  @Prop({ default: false })
  isRead: boolean = false;
}

export const NotificationSchema = SchemaFactory.createForClass(Notification);

NotificationSchema.virtual('employer', {
  ref: 'Employer',
  localField: 'employerId',
  foreignField: 'id',
  justOne: true,
});
