import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { OFFLINE_LEASE_MS, Shop } from './schemas/shop.schema';
import { ShopDevice } from './schemas/shop-device.schema';
import { OfflineTillDeviceDto, RegisterDeviceDto } from './dto/shop.dto';

export interface AuthUser {
  id: string;
  role: 'EMPLOYER' | 'EMPLOYEE';
  shopId?: string;
  username?: string;
}

/**
 * The shop's offline till: the one device that may keep selling while it
 * cannot reach the server. Only one device per shop holds the role, so two
 * offline devices never sell from the same out-of-date stock.
 */
@Injectable()
export class OfflineTillService {
  constructor(
    @InjectModel(Shop.name) private shopModel: Model<Shop>,
    @InjectModel(ShopDevice.name) private deviceModel: Model<ShopDevice>,
  ) {}

  /**
   * Called by the app after sign-in, so the employer can pick the device as
   * the offline till. Returns the shop's current till for the app to compare
   * with its own device id.
   */
  async registerDevice(shopId: string, user: AuthUser, dto: RegisterDeviceDto) {
    const shop = await this.findShopFor(shopId, user);

    await this.deviceModel.updateOne(
      { shopId, deviceId: dto.deviceId },
      {
        $set: {
          name: dto.name,
          lastSeenAt: new Date(),
          ...(user.role === 'EMPLOYEE' && { lastEmployee: user.username }),
        },
      },
      { upsert: true },
    );

    return {
      message: 'Device registered',
      data: { offlineTill: shop.offlineTill ?? null },
    };
  }

  async getDevices(shopId: string, user: AuthUser) {
    const shop = await this.findShopFor(shopId, user, { employerOnly: true });
    const devices = await this.deviceModel
      .find({ shopId })
      .sort({ lastSeenAt: -1 })
      .lean();

    return {
      message: 'Devices fetched successfully',
      data: { devices, offlineTill: shop.offlineTill ?? null },
    };
  }

  async assign(shopId: string, user: AuthUser, dto: OfflineTillDeviceDto) {
    const shop = await this.findShopFor(shopId, user, { employerOnly: true });
    if (shop.hasPaymentAuthorization) {
      throw new BadRequestException(
        'Shops that require payment authorization cannot sell offline',
      );
    }

    const device = await this.deviceModel.findOne({
      shopId,
      deviceId: dto.deviceId,
    });
    if (!device) {
      throw new NotFoundException('Device not found for this shop');
    }

    // A fresh code on every assignment, so receipts the new till numbers
    // can never repeat ones an earlier till printed
    const counted = await this.shopModel.findOneAndUpdate(
      { id: shopId },
      { $inc: { offlineTillCount: 1 } },
      { returnDocument: 'after' },
    );

    const now = new Date();
    const updated = await this.shopModel.findOneAndUpdate(
      { id: shopId },
      {
        $set: {
          offlineTill: {
            deviceId: device.deviceId,
            deviceName: device.name,
            code: `T${counted!.offlineTillCount}`,
            assignedAt: now,
            leaseExpiresAt: new Date(now.getTime() + OFFLINE_LEASE_MS),
          },
        },
      },
      { returnDocument: 'after' },
    );

    return {
      message: `${device.name} is now the offline till`,
      data: { offlineTill: updated?.offlineTill ?? null },
    };
  }

  async remove(shopId: string, user: AuthUser) {
    await this.findShopFor(shopId, user, { employerOnly: true });
    await this.shopModel.updateOne(
      { id: shopId },
      { $set: { offlineTill: null } },
    );

    return {
      message: 'Offline selling turned off for this shop',
      data: { offlineTill: null },
    };
  }

  /**
   * Called by the till whenever it is online: its permission then runs for
   * another 24 hours from now. Returns null if the device is not the till.
   */
  async renew(shopId: string, user: AuthUser, dto: OfflineTillDeviceDto) {
    await this.findShopFor(shopId, user);

    const now = new Date();
    const updated = await this.shopModel.findOneAndUpdate(
      {
        id: shopId,
        'offlineTill.deviceId': dto.deviceId,
        hasPaymentAuthorization: { $ne: true },
      },
      {
        $set: {
          'offlineTill.leaseExpiresAt': new Date(
            now.getTime() + OFFLINE_LEASE_MS,
          ),
        },
      },
      { returnDocument: 'after' },
    );

    await this.deviceModel.updateOne(
      { shopId, deviceId: dto.deviceId },
      { $set: { lastSeenAt: now } },
    );

    return {
      message: updated ? 'Offline permission renewed' : 'Not the offline till',
      data: { offlineTill: updated?.offlineTill ?? null },
    };
  }

  /** The shop, if `user` is its employer or (unless employerOnly) works in it */
  private async findShopFor(
    shopId: string,
    user: AuthUser,
    { employerOnly = false } = {},
  ) {
    const shop = await this.shopModel.findOne({ id: shopId });
    if (!shop) {
      throw new NotFoundException('Shop not found');
    }

    const isEmployer = user.role === 'EMPLOYER' && shop.employerId === user.id;
    const isEmployee =
      !employerOnly && user.role === 'EMPLOYEE' && user.shopId === shopId;
    if (!isEmployer && !isEmployee) {
      throw new ForbiddenException('You do not have access to this shop');
    }

    return shop;
  }
}
