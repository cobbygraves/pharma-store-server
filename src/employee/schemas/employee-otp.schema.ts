import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { Types } from 'mongoose';

@Schema({ timestamps: false })
export class EmployeeOtp extends Document {
  @Prop({ required: true, type: Types.ObjectId, ref: 'Employee' })
  userId: Types.ObjectId;

  @Prop({ required: true })
  otpCode: string;

  @Prop({ required: true })
  expiresAt: Date;

  @Prop({ default: false })
  verified: boolean;

  @Prop({ default: () => new Date() })
  createdAt: Date;
}

export const EmployeeOtpSchema = SchemaFactory.createForClass(EmployeeOtp);

// TTL Index - documents will be automatically deleted after expiration
EmployeeOtpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
