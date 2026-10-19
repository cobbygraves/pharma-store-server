import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export enum TransactionType {
  INCOME = 'INCOME',
  EXPENSE = 'EXPENSE',
}

/** Recorded as the employee on income the system books from sales */
export const SALES_MANAGER = {
  id: '36c44141-45eb-4e25-a67b-d5f3766ff66c',
  username: 'Sales Manager',
};

export class ShopInfo {
  @Prop()
  name?: string;
}

export class EmployeeInfo {
  @Prop()
  username?: string;
}

@Schema({ timestamps: true, toJSON: { virtuals: true } })
export class Transaction extends Document {
  @Prop({ required: true, unique: true })
  id: string = '';

  @Prop({ required: true, enum: TransactionType })
  type?: TransactionType;

  @Prop({ default: '' })
  description: string = '';

  @Prop({ required: true })
  amount: number = 0;

  @Prop({ type: ShopInfo })
  shop?: ShopInfo;

  @Prop({ required: true })
  employerId: string = '';

  @Prop({ type: EmployeeInfo })
  employee?: EmployeeInfo;

  @Prop({ required: true })
  employeeId: string = '';

  @Prop({ required: true })
  shopId: string = '';

  @Prop({ default: () => new Date() })
  createdAt?: Date;

  @Prop({ default: () => new Date() })
  updatedAt?: Date;
}

export const TransactionSchema = SchemaFactory.createForClass(Transaction);
