import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: false, toJSON: { virtuals: true } })
export class Shop extends Document {
  @Prop({ required: true, unique: true })
  id: string = '';

  @Prop({ required: true })
  employerId: string = '';

  @Prop({ required: true })
  name: string = '';

  @Prop({ default: false })
  hasPaymentAuthorization: boolean = false;

  @Prop({ required: true })
  location: string = '';

  @Prop({ default: '0' })
  currentSales: string = '0';

  @Prop({ default: true })
  isSalesOpen: boolean = false;

  @Prop({ default: () => new Date() })
  createdAt?: Date;
}

export const ShopSchema = SchemaFactory.createForClass(Shop);

// Add virtual for employer
ShopSchema.virtual('employer', {
  ref: 'Employer',
  localField: 'employerId',
  foreignField: 'id',
  justOne: true,
});
