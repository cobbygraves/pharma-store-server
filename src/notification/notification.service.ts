import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { randomUUID } from 'crypto';
import { Notification } from './schemas/notification.schema';
import { ExpoToken, PushRecipientRole } from './schemas/expo-token.schema';
import { Employee } from '../employee/schemas/employee.schema';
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
    @InjectModel(Employee.name) private employeeModel: Model<Employee>,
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
    userId: string,
    role: PushRecipientRole,
    dto: UpsertExpoTokenDto,
  ): Promise<ExpoToken> {
    return this.expoTokenModel
      .findOneAndUpdate(
        { token: dto.token },
        {
          $set: { userId, role },
          $setOnInsert: { id: randomUUID() },
        },
        { upsert: true, new: true },
      )
      .exec() as Promise<ExpoToken>;
  }

  async removeExpoToken(userId: string, token: string) {
    await this.expoTokenModel.deleteOne({ userId, token }).exec();
  }

  async getExpoTokens(userId: string): Promise<ExpoToken[]> {
    return this.expoTokenModel.find({ userId }).exec();
  }

  /**
   * Sends one push to each of these employers that is on a Silver, Gold or
   * Premium plan; the rest are skipped. includeExpired also reaches employers
   * whose premium plan has run out, for notices about the plan itself.
   */
  async sendPushToEmployers(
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
      .find({ role: 'EMPLOYER', userId: { $in: eligible } })
      .distinct('token');
    if (tokens.length === 0) return;

    await sendPushNotification(tokens, title, body);
  }

  /**
   * Pushes to the active employees of these shops, since they are the ones
   * selling there. exceptEmployeeId leaves out whoever caused the event.
   */
  async sendPushToShops(
    shopIds: string[],
    title: string,
    body: string,
    { exceptEmployeeId }: { exceptEmployeeId?: string } = {},
  ) {
    const ids = [...new Set(shopIds)];
    if (ids.length === 0) return;
    await this.pushToEmployees(
      {
        shopId: { $in: ids },
        ...(exceptEmployeeId && { id: { $ne: exceptEmployeeId } }),
      },
      title,
      body,
    );
  }

  /**
   * Push notifications are part of the Silver, Gold and Premium plans, so
   * employees of employers on any other plan are skipped.
   */
  private async pushToEmployees(
    filter: Record<string, unknown>,
    title: string,
    body: string,
  ) {
    const employees = await this.employeeModel
      .find({ ...filter, isActive: true }, { id: 1, employerId: 1 })
      .lean();
    if (employees.length === 0) return;

    const employerIds = [...new Set(employees.map((e) => e.employerId))];
    const eligible = new Set<string>(
      await this.subscriptionModel
        .find(premiumPlanFilter(employerIds))
        .distinct('employerId'),
    );
    const employeeIds = employees
      .filter((e) => eligible.has(e.employerId))
      .map((e) => e.id);
    if (employeeIds.length === 0) return;

    const tokens = await this.expoTokenModel
      .find({ role: 'EMPLOYEE', userId: { $in: employeeIds } })
      .distinct('token');
    if (tokens.length === 0) return;

    await sendPushNotification(tokens, title, body);
  }
}
