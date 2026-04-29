import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class Employer extends Document {
  @Prop({ required: true, unique: true })
  id: string = '';

  @Prop({ required: true, unique: true })
  mobile: string = '';

  @Prop({ required: true })
  username: string = '';

  @Prop({ required: true, select: false })
  pin?: string;

  @Prop({ default: 'EMPLOYER' })
  role?: string;

  @Prop({ default: null })
  shopId?: string;

  @Prop({ default: () => new Date() })
  createdAt?: Date;

  @Prop({ default: () => new Date() })
  updatedAt?: Date;
}

export const EmployerSchema = SchemaFactory.createForClass(Employer);
