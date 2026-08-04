import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { ShopSchema } from '../../shop/schemas/shop.schema';

@Schema({ timestamps: false, toJSON: { virtuals: true } })
export class Employee extends Document {
  @Prop({ required: true, unique: true })
  id: string = '';

  @Prop({ required: true, unique: true })
  mobile: string = '';

  @Prop({ required: true })
  username: string = '';

  @Prop({ default: true })
  isActive: boolean = true;

  @Prop({ default: 'EMPLOYEE' })
  role: string = 'EMPLOYEE';

  @Prop({ default: false })
  viewStock: boolean = false;

  @Prop({ default: false })
  viewSales: boolean = false;

  @Prop({ default: false })
  authorizePayment: boolean = false;

  @Prop({ required: true })
  employerId: string = '';

  @Prop({ required: true })
  shopId?: string;

  @Prop({ type: ShopSchema.pick(['name']) })
  shop?: { name: string };

  @Prop({ default: () => new Date() })
  createdAt?: Date;

  @Prop({ default: () => new Date() })
  updatedAt?: Date;
}

export const EmployeeSchema = SchemaFactory.createForClass(Employee);

// Remove compound indexes to allow null values
EmployeeSchema.index({ shopId: 1 }, { sparse: true });

// Add virtuals
EmployeeSchema.virtual('employer', {
  ref: 'Employer',
  localField: 'employerId',
  foreignField: 'id',
  justOne: true,
});

// Middleware to auto-embed shop data
EmployeeSchema.pre('save', async function () {
  const employee = this as Employee;
  if (employee.shopId && !employee.shop) {
    const db = this.db;
    const ShopModel = db.model('Shop');
    const shop = await ShopModel.findOne({ id: employee.shopId });
    if (shop) {
      employee.shop = { name: shop.name };
    }
  }
});
