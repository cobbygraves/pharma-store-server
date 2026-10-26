import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { OFFLINE_LEASE_MS, Shop } from './schemas/shop.schema';
import { ShopDevice } from './schemas/shop-device.schema';
import { DeviceDto, RegisterDeviceDto } from './dto/shop.dto';
import { SubscriptionService } from '../subscription/subscription.service';

export interface AuthUser {
  id: string;
  role: 'EMPLOYER' | 'EMPLOYEE';
  shopId?: string;
  username?: string;
}

/**
 * Offline selling: every device that signs in to a shop may keep selling
 * while it cannot reach the server, from the stock on the shelf in front of
 * it. Each device holds its own 24-hour permission, renewed while it is
 * online, and only while the employer is on a Silver, Gold or Premium plan.
 */
@Injectable()
export class OfflineSellingService {
  constructor(
    @InjectModel(Shop.name) private shopModel: Model<Shop>,
    @InjectModel(ShopDevice.name) private deviceModel: Model<ShopDevice>,
    private subscriptionService: SubscriptionService,
  ) {}

  /**
   * Called by the app after sign-in. Returns the device's offline permission,
   * or null if the shop may not sell offline.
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
      data: { offlinePermission: await this.grant(shop, dto.deviceId) },
    };
  }

  /**
   * Called by the device whenever it is online: its permission then runs for
   * another 24 hours from now. Returns null if the shop may not sell offline.
   */
  async renew(shopId: string, user: AuthUser, dto: DeviceDto) {
    const shop = await this.findShopFor(shopId, user);
    const offlinePermission = await this.grant(shop, dto.deviceId);

    return {
      message: offlinePermission
        ? 'Offline permission renewed'
        : 'Offline selling is not available for this shop',
      data: { offlinePermission },
    };
  }

  /**
   * Gives the device a receipt code if it has none and starts its 24 hours,
   * or takes the permission away if the shop no longer qualifies.
   */
  private async grant(shop: Shop, deviceId: string) {
    const device = await this.deviceModel.findOne({
      shopId: shop.id,
      deviceId,
    });
    if (!device) return null;

    const now = new Date();
    const allowed =
      !shop.hasPaymentAuthorization &&
      (await this.subscriptionService.hasPremiumPlan(shop.employerId));
    if (!allowed) {
      await this.deviceModel.updateOne(
        { _id: device._id },
        { $set: { offlineUntil: null, lastSeenAt: now } },
      );
      return null;
    }

    let code = device.code;
    if (!code) {
      // A code never handed out before, so receipts this device numbers can
      // never repeat ones another device printed
      const counted = await this.shopModel.findOneAndUpdate(
        { id: shop.id },
        { $inc: { offlineTillCount: 1 } },
        { returnDocument: 'after' },
      );
      code = `T${counted!.offlineTillCount}`;
    }

    const updated = await this.deviceModel.findOneAndUpdate(
      { _id: device._id },
      [
        {
          $set: {
            // A request running at the same time may have set one first
            code: { $ifNull: ['$code', code] },
            offlineUntil: new Date(now.getTime() + OFFLINE_LEASE_MS),
            lastSeenAt: now,
          },
        },
      ],
      { returnDocument: 'after', updatePipeline: true },
    );

    return {
      code: updated!.code!,
      offlineUntil: updated!.offlineUntil!,
    };
  }

  /** The shop, if `user` is its employer or works in it */
  private async findShopFor(shopId: string, user: AuthUser) {
    const shop = await this.shopModel.findOne({ id: shopId });
    if (!shop) {
      throw new NotFoundException('Shop not found');
    }

    const isEmployer = user.role === 'EMPLOYER' && shop.employerId === user.id;
    const isEmployee = user.role === 'EMPLOYEE' && user.shopId === shopId;
    if (!isEmployer && !isEmployee) {
      throw new ForbiddenException('You do not have access to this shop');
    }

    return shop;
  }
}
