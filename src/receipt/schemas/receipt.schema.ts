import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { ShopSchema } from '@/src/shop/schemas/shop.schema';
import { EmployeeSchema } from '@/src/employee/schemas/employee.schema';

export class EmbeddedShop {
  @Prop({ required: true })
  name: string = '';

  @Prop({ required: true })
  location: string = '';
}

@Schema({ timestamps: true })
export class Receipt extends Document {
  @Prop({ required: true, unique: true })
  id: string = '';

  @Prop({ required: true })
  code: string = '';

  @Prop({ required: true })
  shopId: string = '';

  @Prop({ required: true })
  employeeId: string = '';

  @Prop()
  shop?: EmbeddedShop;

  @Prop()
  employee?: string;

  @Prop({ required: true, default: [] })
  products: {
    name: String;
    quantity: Number;
    price: Number;
  }[] = [];

  @Prop({ default: () => new Date() })
  createdAt: Date = new Date();

  @Prop({ default: () => new Date() })
  updatedAt: Date = new Date();
}

export const ReceiptSchema = SchemaFactory.createForClass(Receipt);
