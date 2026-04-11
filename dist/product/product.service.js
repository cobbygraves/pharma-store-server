"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProductService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const uuid_1 = require("uuid");
const product_schema_1 = require("./schemas/product.schema");
let ProductService = class ProductService {
    productModel;
    constructor(productModel) {
        this.productModel = productModel;
    }
    async createProduct(createProductDto) {
        const productData = {
            id: (0, uuid_1.v4)(),
            ...createProductDto,
        };
        const newProduct = new this.productModel(productData);
        const product = await newProduct.save();
        return {
            message: 'Product created successfully',
            data: product,
        };
    }
    async getProducts(shopId) {
        const products = await this.productModel.find({ shopId }).sort({ name: 1 });
        return {
            message: 'Products fetched successfully',
            data: products,
        };
    }
    async searchProducts(searchTerm, shopId) {
        const products = await this.productModel
            .find({
            shopId,
            name: { $regex: searchTerm, $options: 'i' },
        })
            .sort({ name: 1 });
        return {
            message: 'Products searched successfully',
            data: products,
        };
    }
    async getProduct(id) {
        const product = await this.productModel.findOne({ id });
        if (!product) {
            throw new common_1.NotFoundException('Product not found');
        }
        return {
            message: 'Product fetched successfully',
            data: product,
        };
    }
    async updateProduct(id, updateProductDto) {
        const product = await this.productModel.findOneAndUpdate({ id }, updateProductDto, { new: true });
        if (!product) {
            throw new common_1.NotFoundException('Product not found');
        }
        return {
            message: 'Product updated successfully',
            data: product,
        };
    }
};
exports.ProductService = ProductService;
exports.ProductService = ProductService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(product_schema_1.Product.name)),
    __metadata("design:paramtypes", [mongoose_2.Model])
], ProductService);
