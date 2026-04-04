import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { Types } from 'mongoose';

@Schema({ timestamps: false })
export class EmployerOtp extends Document {
  @Prop({ required: true, type: Types.ObjectId, ref: 'Employer' })
  userId?: Types.ObjectId;

  @Prop({ required: true })
  otpCode: string = '';

  @Prop({ required: true })
  expiresAt?: Date;

  @Prop({ default: false })
  verified: boolean = false;

  @Prop({ default: () => new Date() })
  createdAt?: Date;
}

export const EmployerOtpSchema = SchemaFactory.createForClass(EmployerOtp);

// TTL Index - documents will be automatically deleted after expiration
EmployerOtpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
