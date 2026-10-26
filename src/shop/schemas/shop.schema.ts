import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

/** How long a device may keep selling without reaching the server */
export const OFFLINE_LEASE_MS = 24 * 60 * 60 * 1000;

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

  // Counts the receipt codes handed to devices, so a code is never reused
  // and two devices can never number receipts the same way
  @Prop({ default: 0 })
  offlineTillCount: number = 0;

  // When the nightly job last moved currentSales into a transaction. Offline
  // sales made before it are booked to their own day instead.
  @Prop()
  lastSalesResetAt?: Date;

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
