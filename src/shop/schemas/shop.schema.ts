import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

/** How long the offline till may keep selling without reaching the server */
export const OFFLINE_LEASE_MS = 24 * 60 * 60 * 1000;

/**
 * The one device allowed to sell while it cannot reach the server. Its
 * permission (`leaseExpiresAt`) is renewed whenever it is online, so it runs
 * out 24 hours after the till last had a connection.
 */
@Schema({ _id: false })
export class OfflineTill {
  @Prop({ required: true })
  deviceId: string = '';

  @Prop({ required: true })
  deviceName: string = '';

  // Prefix for the receipts the till numbers itself, e.g. RCP-T2-0001
  @Prop({ required: true })
  code: string = '';

  @Prop({ required: true })
  assignedAt: Date = new Date();

  @Prop({ required: true })
  leaseExpiresAt: Date = new Date();
}

export const OfflineTillSchema = SchemaFactory.createForClass(OfflineTill);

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

  @Prop({ type: OfflineTillSchema, default: null })
  offlineTill?: OfflineTill | null;

  // Counts tills ever assigned, so a till code is never reused and two tills
  // can never number receipts the same way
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
