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
exports.ShopController = void 0;
const common_1 = require("@nestjs/common");
const shop_service_1 = require("./shop.service");
const auth_service_1 = require("../authentication/auth/auth.service");
const shop_dto_1 = require("./dto/shop.dto");
let ShopController = class ShopController {
    shopService;
    authService;
    constructor(shopService, authService) {
        this.shopService = shopService;
        this.authService = authService;
    }
    async createShop(createShopDto, req) {
        const { accessToken } = req.cookies;
        if (!accessToken) {
            throw new common_1.BadRequestException('Unauthorized');
        }
        const decoded = this.authService.verifyAccessToken(accessToken);
        if (!decoded) {
            throw new common_1.BadRequestException('Forbidden');
        }
        return this.shopService.createShop(createShopDto, decoded.id);
    }
    async getShops(req) {
        const { accessToken } = req.cookies;
        if (!accessToken) {
            throw new common_1.BadRequestException('Unauthorized');
        }
        const decoded = this.authService.verifyAccessToken(accessToken);
        if (!decoded) {
            throw new common_1.BadRequestException('Forbidden');
        }
        return this.shopService.getShops(decoded.id);
    }
    async getShop(id, req) {
        const { accessToken } = req.cookies;
        if (!accessToken) {
            throw new common_1.BadRequestException('Unauthorized');
        }
        const decoded = this.authService.verifyAccessToken(accessToken);
        if (!decoded) {
            throw new common_1.BadRequestException('Forbidden');
        }
        return this.shopService.getShop(id);
    }
    async updateShop(id, updateShopDto, req) {
        const { accessToken } = req.cookies;
        if (!accessToken) {
            throw new common_1.BadRequestException('Unauthorized');
        }
        const decoded = this.authService.verifyAccessToken(accessToken);
        if (!decoded) {
            throw new common_1.BadRequestException('Forbidden');
        }
        return this.shopService.updateShop(id, updateShopDto);
    }
};
exports.ShopController = ShopController;
__decorate([
    (0, common_1.Post)(),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [shop_dto_1.CreateShopDto, Object]),
    __metadata("design:returntype", Promise)
], ShopController.prototype, "createShop", null);
__decorate([
    (0, common_1.Get)(),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ShopController.prototype, "getShops", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], ShopController.prototype, "getShop", null);
__decorate([
    (0, common_1.Put)(':id'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, shop_dto_1.UpdateShopDto, Object]),
    __metadata("design:returntype", Promise)
], ShopController.prototype, "updateShop", null);
exports.ShopController = ShopController = __decorate([
    (0, common_1.Controller)('shop'),
    __metadata("design:paramtypes", [shop_service_1.ShopService,
        auth_service_1.AuthService])
], ShopController);
