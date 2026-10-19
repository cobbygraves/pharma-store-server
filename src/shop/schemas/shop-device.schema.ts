import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

/**
 * A phone, tablet or browser that has signed in to a shop. The employer picks
 * the shop's offline till from these.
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
}

export const ShopDeviceSchema = SchemaFactory.createForClass(ShopDevice);
ShopDeviceSchema.index({ shopId: 1, deviceId: 1 }, { unique: true });
