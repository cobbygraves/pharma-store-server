import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export class EmbeddedShop {
  @Prop({ required: true })
  name: string = '';

  @Prop({ required: true })
  location: string = '';
}

/**
 * A product line on a payment request. Mirrors a receipt product line and
 * additionally keeps the product id and cost price, which are needed to deduct
 * stock once the request is authorized and paid for.
 */
@Schema({ _id: false })
export class PaymentRequestProduct {
  @Prop()
  id?: string;

  @Prop({ required: true })
  name: string = '';

  @Prop({ required: true })
  quantity: number = 0;

  @Prop({ required: true })
  price: number = 0;

  @Prop()
  costPrice?: number;
}

export const PaymentRequestProductSchema = SchemaFactory.createForClass(
  PaymentRequestProduct,
);

@Schema({ timestamps: true })
export class PaymentRequest extends Document {
  @Prop({ required: true, unique: true })
  id: string = '';

  // The authorize code shown to the employee authorizing the payment.
  @Prop({ required: true, unique: true })
  code: string = '';

  @Prop({ required: true })
  shopId: string = '';

  @Prop({ required: true })
  employeeId: string = '';

  @Prop()
  shop?: EmbeddedShop;

  // Username of the employee who requested payment.
  @Prop()
  employee?: string;

  @Prop({ type: [PaymentRequestProductSchema], required: true, default: [] })
  products: PaymentRequestProduct[] = [];

  @Prop({ default: () => new Date() })
  createdAt: Date = new Date();

  @Prop({ default: () => new Date() })
  updatedAt: Date = new Date();
}

export const PaymentRequestSchema =
  SchemaFactory.createForClass(PaymentRequest);

PaymentRequestSchema.index({ shopId: 1, createdAt: -1 });
