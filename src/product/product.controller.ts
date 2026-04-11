import {
  Controller,
  Post,
  Get,
  Put,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ProductService } from './product.service';
import { CreateProductDto, UpdateProductDto } from './dto/product.dto';

@Controller('product')
export class ProductController {
  constructor(private productService: ProductService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createProduct(@Body() createProductDto: CreateProductDto) {
    return this.productService.createProduct(createProductDto);
  }

  @Get('shop/:shopId')
  @HttpCode(HttpStatus.OK)
  async getProducts(@Param('shopId') shopId: string) {
    return this.productService.getProducts(shopId);
  }

  @Get('search/:shopId')
  @HttpCode(HttpStatus.OK)
  async searchProducts(
    @Param('shopId') shopId: string,
    @Query('q') searchTerm: string,
  ) {
    return this.productService.searchProducts(searchTerm, shopId);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  async getProduct(@Param('id') id: string) {
    return this.productService.getProduct(id);
  }

  @Put(':id')
  @HttpCode(HttpStatus.OK)
  async updateProduct(
    @Param('id') id: string,
    @Body() updateProductDto: UpdateProductDto,
  ) {
    return this.productService.updateProduct(id, updateProductDto);
  }
}
