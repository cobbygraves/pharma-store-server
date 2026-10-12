import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { ShopSchema } from '@/src/shop/schemas/shop.schema';
import { EmployeeSchema } from '@/src/employee/schemas/employee.schema';

/** A receipt line. Sales made through POST /sale also record the product
 * and the batches the units came from. */
export interface ReceiptLine {
  name: string;
  quantity: number;
  price: number;
  productId?: string;
  batches?: {
    batchId: string;
    batchNo?: string;
    expiryDate: Date | null;
    quantity: number;
  }[];
}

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
  products: ReceiptLine[] = [];

  @Prop({ default: () => new Date() })
  createdAt: Date = new Date();

  @Prop({ default: () => new Date() })
  updatedAt: Date = new Date();
}

export const ReceiptSchema = SchemaFactory.createForClass(Receipt);
