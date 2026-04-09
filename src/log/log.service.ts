import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import { Log } from './schemas/log.schema';
import { CreateLogDto, LogFilterDto } from './dto/log.dto';

@Injectable()
export class LogService {
  constructor(@InjectModel(Log.name) private logModel: Model<Log>) {}

  async createLog(createLogDto: CreateLogDto) {
    const logData = {
      id: uuidv4(),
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
    const { shopId, type, performerName, startDate, endDate } = filterDto;
    const filter: any = {};

    // Add filters conditionally
    if (shopId && shopId.trim()) {
      filter.shopId = shopId;
    }

    // Skip type filter if it's not provided
    if (type !== 'undefined') {
      filter.type = type;
    }

    if (performerName !== 'undefined' && performerName?.trim()) {
      filter.performerName = { $regex: performerName, $options: 'i' };
    }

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

    // Fetch logs with filters, sorted by createdAt descending
    const logs = await this.logModel.find(filter).sort({ createdAt: -1 });

    return {
      message: 'Logs fetched successfully',
      data: logs,
    };
  }
}
