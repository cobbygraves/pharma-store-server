import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { randomUUID } from 'crypto';
import { Log } from './schemas/log.schema';
import { CreateLogDto, LogFilterDto } from './dto/log.dto';

@Injectable()
export class LogService {
  constructor(@InjectModel(Log.name) private logModel: Model<Log>) {}

  async createLog(createLogDto: CreateLogDto) {
    const logData = {
      id: randomUUID(),
      ...createLogDto,
    };

    const newLog = new this.logModel(logData);
    const log = await newLog.save();

    return {
      message: 'Log created successfully',
      data: log,
    };
  }

  async getLogs(filterDto: LogFilterDto) {
    const {
      shopId,
      type,
      performerName,
      startDate,
      endDate,
      currentPage = 1,
      limit = 10,
    } = filterDto;
    const filter: any = {};

    if (shopId && shopId.trim()) filter.shopId = shopId;
    if (type) filter.type = type;
    if (performerName?.trim())
      filter.performerName = { $regex: performerName, $options: 'i' };
    if (startDate && startDate.trim()) {
      if (!filter.createdAt) filter.createdAt = {};
      filter.createdAt.$gte = new Date(startDate);
    }
    if (endDate && endDate.trim()) {
      if (!filter.createdAt) filter.createdAt = {};
      const endOfDay = new Date(endDate);
      endOfDay.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = endOfDay;
    }

    const skip = (currentPage - 1) * limit;
    const [total, logs] = await Promise.all([
      this.logModel.countDocuments(filter),
      this.logModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
    ]);

    return {
      message: 'Logs fetched successfully',
      data: logs,
      total,
      currentPage,
      limit,
    };
  }
}
