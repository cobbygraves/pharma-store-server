import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: false, toJSON: { virtuals: true } })
export class Employee extends Document {
  @Prop({ required: true, unique: true })
  id: string;

  @Prop({ required: true, unique: true })
  mobile: string;

  @Prop({ required: true })
  username: string;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ default: 'EMPLOYEE' })
  role: string;

  @Prop({ required: true })
  employerId: string;

  @Prop({ required: true })
  shopId: string;

  @Prop()
  shopName?: string;

  @Prop({ default: () => new Date() })
  createdAt: Date;

  @Prop({ default: () => new Date() })
  updatedAt: Date;
}

export const EmployeeSchema = SchemaFactory.createForClass(Employee);

// Add virtuals
EmployeeSchema.virtual('employer', {
  ref: 'Employer',
  localField: 'employerId',
  foreignField: 'id',
  justOne: true,
});

EmployeeSchema.virtual('shop', {
  ref: 'Shop',
  localField: 'shopId',
  foreignField: 'id',
  justOne: true,
});
