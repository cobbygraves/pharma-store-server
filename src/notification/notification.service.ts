import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { randomUUID } from 'crypto';
import { Notification } from './schemas/notification.schema';
import { ExpoToken } from './schemas/expo-token.schema';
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
}
