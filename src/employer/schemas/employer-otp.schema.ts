import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ObjectId } from 'mongodb';
import { Document } from 'mongoose';
import { Types } from 'mongoose';

@Schema({ timestamps: false })
export class EmployerOtp extends Document {
  @Prop({ required: true, type: Types.ObjectId, ref: 'Employer' })
  userId: Types.ObjectId = new ObjectId();

  @Prop({ required: true })
  otpCode: string = '';

  @Prop({ required: true })
  expiresAt: Date = new Date();

  @Prop({ default: false })
  verified: boolean = false;

  @Prop({ default: () => new Date() })
  createdAt: Date = new Date();
}

export const EmployerOtpSchema = SchemaFactory.createForClass(EmployerOtp);

// TTL Index - documents will be automatically deleted after expiration
EmployerOtpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
