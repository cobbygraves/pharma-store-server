import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export enum LogType {
  PRODUCT_UPDATE = 'PRODUCT_UPDATE',
  NEW_PRODUCT = 'NEW_PRODUCT',
  SALE = 'SALE',
}

@Schema({ timestamps: false })
export class Log extends Document {
  @Prop({ required: true, unique: true })
  id: string = '';

  @Prop({ required: true, enum: LogType })
  type: LogType = LogType.SALE;

  @Prop({ required: true })
  productName: string = '';

  @Prop({ required: true })
  performerName: string = '';

  @Prop({ required: true })
  shopId: string = '';

  @Prop()
  price?: number;

  @Prop()
  oldQuantity?: number;

  @Prop()
  newQuantity?: number;

  @Prop()
  oldPrice?: number;

  @Prop()
  newPrice?: number;

  @Prop({ default: () => new Date() })
  createdAt: Date = new Date();
}

export const LogSchema = SchemaFactory.createForClass(Log);
