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
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmployeeSchema = exports.Employee = void 0;
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const shop_schema_1 = require("../../shop/schemas/shop.schema");
let Employee = class Employee extends mongoose_2.Document {
    id = '';
    mobile = '';
    username = '';
    isActive = true;
    role = 'EMPLOYEE';
    employerId;
    shopId;
    shop;
    createdAt;
    updatedAt;
};
exports.Employee = Employee;
__decorate([
    (0, mongoose_1.Prop)({ required: true, unique: true }),
    __metadata("design:type", String)
], Employee.prototype, "id", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, unique: true }),
    __metadata("design:type", String)
], Employee.prototype, "mobile", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], Employee.prototype, "username", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: true }),
    __metadata("design:type", Boolean)
], Employee.prototype, "isActive", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: 'EMPLOYEE' }),
    __metadata("design:type", String)
], Employee.prototype, "role", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], Employee.prototype, "employerId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], Employee.prototype, "shopId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: shop_schema_1.ShopSchema.pick(['name']) }),
    __metadata("design:type", Object)
], Employee.prototype, "shop", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: () => new Date() }),
    __metadata("design:type", Date)
], Employee.prototype, "createdAt", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: () => new Date() }),
    __metadata("design:type", Date)
], Employee.prototype, "updatedAt", void 0);
exports.Employee = Employee = __decorate([
    (0, mongoose_1.Schema)({ timestamps: false, toJSON: { virtuals: true } })
], Employee);
exports.EmployeeSchema = mongoose_1.SchemaFactory.createForClass(Employee);
exports.EmployeeSchema.index({ shopId: 1 }, { sparse: true });
exports.EmployeeSchema.virtual('employer', {
    ref: 'Employer',
    localField: 'employerId',
    foreignField: 'id',
    justOne: true,
});
exports.EmployeeSchema.pre('save', async function () {
    const employee = this;
    if (employee.shopId && !employee.shop) {
        const db = this.db;
        const ShopModel = db.model('Shop');
        const shop = await ShopModel.findOne({ id: employee.shopId });
        if (shop) {
            employee.shop = { name: shop.name };
        }
    }
});
