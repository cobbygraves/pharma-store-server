import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

/**
 * A phone, tablet or browser that has signed in to a shop. Each one may sell
 * offline while its permission (`offlineUntil`) lasts.
 */
@Schema({ timestamps: true })
export class ShopDevice extends Document {
  // Generated and kept by the app on the device
  @Prop({ required: true })
  deviceId: string = '';

  @Prop({ required: true })
  shopId: string = '';

  // e.g. "Samsung Galaxy A15" or "Chrome on Windows"
  @Prop({ required: true })
  name: string = '';

  @Prop({ default: () => new Date() })
  lastSeenAt: Date = new Date();

  // Username of the employee last signed in on it
  @Prop()
  lastEmployee?: string;

  // Prefix for the receipts it numbers itself while offline, e.g. RCP-T2-0001
  @Prop()
  code?: string;

  // Renewed whenever the device is online and the shop may sell offline, so
  // it runs out 24 hours after the device last had a connection
  @Prop({ type: Date, default: null })
  offlineUntil?: Date | null;
}

export const ShopDeviceSchema = SchemaFactory.createForClass(ShopDevice);
ShopDeviceSchema.index({ shopId: 1, deviceId: 1 }, { unique: true });
