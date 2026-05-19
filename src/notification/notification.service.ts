import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Notification } from './schemas/notification.schema';
import { CreateNotificationDto, UpdateNotificationDto } from './dto/notification.dto';

@Injectable()
export class NotificationService {
  constructor(
    @InjectModel(Notification.name) private notificationModel: Model<Notification>,
  ) {}

  async getNotificationsByEmployerId(employerId: string): Promise<Notification[]> {
    return this.notificationModel
      .find({ employerId })
      .populate('employer')
      .sort({ createdAt: -1 })
      .exec();
  }

  async create(createNotificationDto: CreateNotificationDto): Promise<Notification> {
    const notification = new this.notificationModel(createNotificationDto);
    return notification.save();
  }

  async markAsRead(id: string): Promise<Notification | null> {
    return this.notificationModel
      .findOneAndUpdate({ id }, { isRead: true }, { new: true })
      .exec();
  }
}