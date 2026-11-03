import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { randomUUID } from 'crypto';

export type PushRecipientRole = 'EMPLOYER' | 'EMPLOYEE';

/**
 * A device that receives push notifications, owned by the employer or
 * employee signed in on it. Kept apart from the old employer-only tokens
 * collection, whose unique employerId index would reject these documents.
 */
@Schema({ timestamps: true, collection: 'push_tokens' })
export class ExpoToken extends Document {
  @Prop({ required: true, unique: true, default: () => randomUUID() })
  id: string = '';

  // The employer's or employee's id; one person can be signed in on several phones
  @Prop({ required: true, index: true })
  userId: string = '';

  @Prop({ required: true, enum: ['EMPLOYER', 'EMPLOYEE'] })
  role: PushRecipientRole = 'EMPLOYEE';

  // A shared counter phone belongs to whoever signed in on it last
  @Prop({ required: true, unique: true })
  token: string = '';
}

export const ExpoTokenSchema = SchemaFactory.createForClass(ExpoToken);
