import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Req,
  BadRequestException,
  HttpCode,
} from '@nestjs/common';
import type { Request } from 'express';
import { TransactionService } from './transaction.service';
import { AuthService } from '../authentication/auth/auth.service';
import {
  CreateTransactionDto,
  DashboardTransactionDto,
} from './dto/transaction.dto';

@Controller('transactions')
export class TransactionController {
  constructor(
    private readonly transactionService: TransactionService,
    private readonly authService: AuthService,
  ) {}

  @Post()
  @HttpCode(201)
  async createTransaction(
    @Body() createTransactionDto: CreateTransactionDto,
    @Req() req: Request,
  ) {
    const { accessToken } = req.cookies;
    if (!accessToken) {
      throw new BadRequestException('Unauthorized');
    }

    const decoded = this.authService.verifyAccessToken(accessToken);
    if (!decoded) {
      throw new BadRequestException('Forbidden');
    }

    const transaction = await this.transactionService.createTransaction(
      createTransactionDto,
      decoded.id,
      decoded.shopId,
    );

    return {
      message: 'Transaction created successfully',
      data: transaction,
    };
  }

  @Get('shop/:shopId')
  async getTransactionsByShop(@Param('shopId') shopId: string) {
    const transactions =
      await this.transactionService.getTransactionsByShop(shopId);
    return {
      message: 'Transaction fetched successfully',
      data: transactions,
    };
  }

  @Get('employee/:employeeId')
  async getTransactionsByEmployee(@Param('employeeId') employeeId: string) {
    const transactions =
      await this.transactionService.getTransactionsByEmployee(employeeId);
    return {
      message: 'Transaction fetched successfully',
      data: transactions,
    };
  }

  @Post('overview')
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

  @Get()
  async getTransactions() {
    const transactions = await this.transactionService.getTransactions();
    return {
      message: 'Transaction fetched successfully',
      data: transactions,
    };
  }
}
