import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { ExpoToken } from '../notification/schemas/expo-token.schema';
import { Model } from 'mongoose';
import { sendPushNotification } from '../lib/util';

import { Employer } from '../employer/schemas/employer.schema';
import { InjectModel } from '@nestjs/mongoose';

@Injectable()
export class TransactionSubscriber {
  constructor(
    @InjectModel(Employer.name) private employerModel: Model<Employer>,
    @InjectModel(ExpoToken.name) private expoTokenModel: Model<ExpoToken>,
  ) {}

  @OnEvent('transaction.created')
  async handleTransactionCreatedEvent(employer: { employerId: string }) {
    try {
      console.log('EmployerId: ', employer.employerId);
      const expoToken = await this.expoTokenModel.findOne({
        employerId: employer.employerId,
      });
      if (!expoToken) return;

      const employerData = await this.employerModel.findOne({
        id: employer.employerId,
      });
      if (!employerData) return;

      await sendPushNotification(
        [expoToken.token],
        'New Transaction',
        `Hello ${employerData.username}, you have a new transaction`,
      );
    } catch (err) {
      console.error('Error handling transaction.created event:', err);
    }
  }
}
