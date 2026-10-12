import {
  Controller,
  Post,
  Get,
  Put,
  Patch,
  Body,
  Param,
  Query,
  Req,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { ProductService } from './product.service';
import { ProductExpiryService } from './product-expiry.service';
import {
  CreateProductDto,
  UpdateBatchDto,
  UpdateProductDto,
} from './dto/product.dto';
import { EmployeeStatusGuard } from '../authentication/guards/employee-status.guard';
import { JwtAuthGuard } from '../authentication/guards/jwt.guard';
@Controller('product')
export class ProductController {
  constructor(
    private productService: ProductService,
    private productExpiryService: ProductExpiryService,
  ) {}

  @Post()
  @UseGuards(JwtAuthGuard, EmployeeStatusGuard)
  @HttpCode(HttpStatus.CREATED)
  async createProduct(@Body() createProductDto: CreateProductDto) {
    return this.productService.createProduct(createProductDto);
  }

  @Get('shop/:shopId')
  @UseGuards(JwtAuthGuard, EmployeeStatusGuard)
  @HttpCode(HttpStatus.OK)
  async getProducts(@Param('shopId') shopId: string) {
    return this.productService.getProducts(shopId);
  }

  @Get('search/:shopId')
  @UseGuards(JwtAuthGuard, EmployeeStatusGuard)
  @HttpCode(HttpStatus.OK)
  async searchProducts(
    @Param('shopId') shopId: string,
    @Query('q') searchTerm: string,
  ) {
    return this.productService.searchProducts(searchTerm, shopId);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, EmployeeStatusGuard)
  @HttpCode(HttpStatus.OK)
  async getProduct(@Param('id') id: string) {
    return this.productService.getProduct(id);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, EmployeeStatusGuard)
  @HttpCode(HttpStatus.OK)
  async updateProduct(
    @Param('id') id: string,
    @Body() updateProductDto: UpdateProductDto,
  ) {
    return this.productService.updateProduct(id, updateProductDto);
  }

  @Patch(':id/batches/:batchId')
  @UseGuards(JwtAuthGuard, EmployeeStatusGuard)
  @HttpCode(HttpStatus.OK)
  async updateBatch(
    @Param('id') id: string,
    @Param('batchId') batchId: string,
    @Body() updateBatchDto: UpdateBatchDto,
  ) {
    return this.productService.updateBatch(id, batchId, updateBatchDto);
  }

  @Post(':id/batches/:batchId/write-off')
  @UseGuards(JwtAuthGuard, EmployeeStatusGuard)
  @HttpCode(HttpStatus.OK)
  async writeOffBatch(
    @Param('id') id: string,
    @Param('batchId') batchId: string,
    @Req() req: Request,
  ) {
    const user = req.user as { id: string; username?: string };
    return this.productExpiryService.writeOffBatch(id, batchId, user);
  }
}
