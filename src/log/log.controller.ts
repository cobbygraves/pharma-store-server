import {
  Controller,
  Post,
  Get,
  Body,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { LogService } from './log.service';
import { CreateLogDto, LogFilterDto } from './dto/log.dto';

@Controller('log')
export class LogController {
  constructor(private logService: LogService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createLog(@Body() createLogDto: CreateLogDto) {
    return this.logService.createLog(createLogDto);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  async getLogs(@Query() filterDto: LogFilterDto) {
    return this.logService.getLogs(filterDto);
  }
}
