import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class Product extends Document {
  @Prop({ required: true, unique: true })
  id: string = '';

  @Prop({ required: true })
  name: string = '';

  @Prop({ required: true })
  quantity: number = 0;

  @Prop({ required: true })
  costPrice: number = 0;

  @Prop({ required: true })
  sellingPrice: number = 0;

  @Prop({ required: true })
  shopId: string = '';

  @Prop({ required: true, default: 3 })
  lowStockAlert: number = 3;

  @Prop({ default: () => new Date() })
  createdAt: Date = new Date();

  @Prop({ default: () => new Date() })
  updatedAt: Date = new Date();
}

export const ProductSchema = SchemaFactory.createForClass(Product);
