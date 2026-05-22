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
  handleTransactionCreatedEvent(employerId: string) {
    this.expoTokenModel
      .findOne({ employerId })
      .then(async (expoToken) => {
        if (!expoToken) return;
        const employer = await this.employerModel.findById(employerId);
        if (!employer) return;
        sendPushNotification(
          [expoToken.token],
          'New Transaction',
          `Hello ${employer.username}, you have a new transaction`,
        );
      })
      .catch((err) => {
        console.log(err);
      });
  }
}
