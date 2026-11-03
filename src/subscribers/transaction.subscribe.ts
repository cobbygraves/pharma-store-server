import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { Model } from 'mongoose';
import { NotificationService } from '../notification/notification.service';

import { Employer } from '../employer/schemas/employer.schema';
import { InjectModel } from '@nestjs/mongoose';

@Injectable()
export class TransactionSubscriber {
  constructor(
    @InjectModel(Employer.name) private employerModel: Model<Employer>,
    private readonly notificationService: NotificationService,
  ) {}

  @OnEvent('transaction.created')
  async handleTransactionCreatedEvent(employer: { employerId: string }) {
    try {
      console.log('EmployerId: ', employer.employerId);
      const employerData = await this.employerModel.findOne({
        id: employer.employerId,
      });
      if (!employerData) return;

      await this.notificationService.sendPushToEmployers(
        [employer.employerId],
        'New Transaction',
        `Hello ${employerData.username}, you have a new transaction`,
      );
    } catch (err) {
      console.error('Error handling transaction.created event:', err);
    }
  }
}
