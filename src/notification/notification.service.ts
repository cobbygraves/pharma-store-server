import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { randomUUID } from 'crypto';
import { Notification } from './schemas/notification.schema';
import { ExpoToken } from './schemas/expo-token.schema';
import {
  Subscription,
  premiumPlanFilter,
} from '../subscription/schemas/subscription.schema';
import { sendPushNotification } from '../lib/util';
import {
  CreateNotificationDto,
  UpdateNotificationDto,
  UpsertExpoTokenDto,
} from './dto/notification.dto';

@Injectable()
export class NotificationService {
  constructor(
    @InjectModel(Notification.name)
    private notificationModel: Model<Notification>,
    @InjectModel(ExpoToken.name) private expoTokenModel: Model<ExpoToken>,
    @InjectModel(Subscription.name)
    private subscriptionModel: Model<Subscription>,
  ) {}

  async getNotificationsByEmployerId(
    employerId: string,
  ): Promise<Notification[]> {
    return this.notificationModel
      .find({ employerId })
      .populate('employer')
      .sort({ createdAt: -1 })
      .exec();
  }

  async create(
    createNotificationDto: CreateNotificationDto,
  ): Promise<Notification> {
    const notification = new this.notificationModel(createNotificationDto);
    return notification.save();
  }

  async markAsRead(id: string): Promise<Notification | null> {
    return this.notificationModel
      .findOneAndUpdate({ id }, { isRead: true }, { new: true })
      .exec();
  }

  async createUpdateExpoToken(
    employerId: string,
    dto: UpsertExpoTokenDto,
  ): Promise<ExpoToken> {
    return this.expoTokenModel
      .findOneAndUpdate(
        { employerId },
        {
          $set: { token: dto.token },
          $setOnInsert: { id: randomUUID(), employerId },
        },
        { upsert: true, new: true },
      )
      .exec() as Promise<ExpoToken>;
  }

  async getExpoToken(employerId: string): Promise<ExpoToken | null> {
    return this.expoTokenModel.findOne({ employerId }).exec();
  }

  /**
   * Sends one push to each of these employers that is on a Silver, Gold or
   * Premium plan; the rest are skipped. includeExpired also reaches employers
   * whose premium plan has run out, for notices about the plan itself.
   */
  async sendPush(
    employerIds: string[],
    title: string,
    body: string,
    { includeExpired = false } = {},
  ) {
    const ids = [...new Set(employerIds)];
    if (ids.length === 0) return;

    const eligible = await this.subscriptionModel
      .find(premiumPlanFilter(ids, { includeExpired }))
      .distinct('employerId');
    if (eligible.length === 0) return;

    const tokens = await this.expoTokenModel
      .find({ employerId: { $in: eligible } })
      .distinct('token');
    if (tokens.length === 0) return;

    await sendPushNotification(tokens, title, body);
  }
}
