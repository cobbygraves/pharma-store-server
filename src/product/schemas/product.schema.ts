import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { sellableQuantity } from '../fefo';

export type ExpiryAlertTier = 'D90' | 'D30' | 'D7' | 'EXPIRED';

@Schema({ _id: false })
export class ProductBatch {
  @Prop({ required: true })
  batchId: string = '';

  @Prop()
  batchNo?: string;

  @Prop({ required: true, min: 0 })
  quantity: number = 0;

  // null means the expiry is unknown (stock that existed before batch tracking)
  @Prop({ type: Date, default: null })
  expiryDate: Date | null = null;

  @Prop({ required: true })
  costPrice: number = 0;

  @Prop({ default: () => new Date() })
  receivedAt: Date = new Date();

  @Prop({ type: String, default: null })
  lastExpiryAlert: ExpiryAlertTier | null = null;
}

export const ProductBatchSchema = SchemaFactory.createForClass(ProductBatch);

// optimisticConcurrency: a save() fails if the stock changed after the
// product was loaded (sales bump __v), instead of overwriting the sale
@Schema({
  timestamps: true,
  optimisticConcurrency: true,
  toJSON: { virtuals: true },
})
export class Product extends Document {
  @Prop({ required: true, unique: true })
  id: string = '';

  @Prop({ required: true })
  name: string = '';

  // Total of all batch quantities, kept in sync by ProductService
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

  @Prop({ type: [ProductBatchSchema], default: [] })
  batches: ProductBatch[] = [];

  @Prop({ default: () => new Date() })
  createdAt: Date = new Date();

  @Prop({ default: () => new Date() })
  updatedAt: Date = new Date();
}

export const ProductSchema = SchemaFactory.createForClass(Product);
ProductSchema.index({ 'batches.expiryDate': 1 });

// Units that can be sold right now (unexpired), so the sales screens cap
// quantities with the same rule POST /sale enforces
ProductSchema.virtual('sellableQuantity').get(function (this: Product) {
  return sellableQuantity(this.batches ?? [], new Date());
});
