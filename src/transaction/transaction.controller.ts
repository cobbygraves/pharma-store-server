import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Req,
  UseGuards,
  BadRequestException,
  HttpCode,
} from '@nestjs/common';
import type { Request } from 'express';
import { TransactionService } from './transaction.service';
import { JwtAuthGuard } from '../authentication/guards/jwt.guard';
import {
  CreateTransactionDto,
  DashboardTransactionDto,
  EmployerTransactionFilterDto,
  ShopTransactionFilterDto,
} from './dto/transaction.dto';
import { EmployeeStatusGuard } from '../authentication/guards/employee-status.guard';
import { SubscriptionGuard } from '../authentication/guards/subscription.guard';

@Controller('transaction')
export class TransactionController {
  constructor(private readonly transactionService: TransactionService) {}

  @Post('overview')
  @UseGuards(JwtAuthGuard, SubscriptionGuard)
  @HttpCode(200)
  async getDashboardTransactions(
    @Body() dashboardDto: DashboardTransactionDto,
  ) {
    const result =
      await this.transactionService.getDashboardTransactions(dashboardDto);
    return {
      message: 'Dashboard transactions fetched successfully',
      data: result,
    };
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @UseGuards(EmployeeStatusGuard)
  @HttpCode(201)
  async createTransaction(
    @Body() createTransactionDto: CreateTransactionDto,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    const transaction = await this.transactionService.createTransaction(
      createTransactionDto,
      user.id,
      user.shopId,
    );

    return {
      message: 'Transaction created successfully',
      data: transaction,
    };
  }

  @Post('shop')
  @UseGuards(JwtAuthGuard, SubscriptionGuard)
  @HttpCode(200)
  async getTransactionsByShop(@Body() filterDto: ShopTransactionFilterDto) {
    const result =
      await this.transactionService.getTransactionsByShop(filterDto);
    return {
      message: 'Transaction fetched successfully',
      data: result,
    };
  }

  @Get('employee/:employeeId')
  @UseGuards(JwtAuthGuard, EmployeeStatusGuard)
  async getTransactionsByEmployee(@Param('employeeId') employeeId: string) {
    const transactions =
      await this.transactionService.getTransactionsByEmployee(employeeId);
    return {
      message: 'Transaction fetched successfully',
      data: transactions,
    };
  }

  @Post('employer')
  @UseGuards(JwtAuthGuard, SubscriptionGuard)
  @HttpCode(200)
  async getTransactionsByEmployer(
    @Body() filterDto: EmployerTransactionFilterDto,
  ) {
    const result =
      await this.transactionService.getTransactionsByEmployer(filterDto);
    return {
      message: 'Transaction fetched successfully',
      data: result,
    };
  }
}
