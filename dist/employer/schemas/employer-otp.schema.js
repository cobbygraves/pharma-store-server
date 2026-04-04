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
exports.EmployerOtpSchema = exports.EmployerOtp = void 0;
const mongoose_1 = require("@nestjs/mongoose");
const mongodb_1 = require("mongodb");
const mongoose_2 = require("mongoose");
const mongoose_3 = require("mongoose");
let EmployerOtp = class EmployerOtp extends mongoose_2.Document {
    userId = new mongodb_1.ObjectId();
    otpCode = '';
    expiresAt = new Date();
    verified = false;
    createdAt = new Date();
};
exports.EmployerOtp = EmployerOtp;
__decorate([
    (0, mongoose_1.Prop)({ required: true, type: mongoose_3.Types.ObjectId, ref: 'Employer' }),
    __metadata("design:type", mongoose_3.Types.ObjectId)
], EmployerOtp.prototype, "userId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], EmployerOtp.prototype, "otpCode", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Date)
], EmployerOtp.prototype, "expiresAt", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: false }),
    __metadata("design:type", Boolean)
], EmployerOtp.prototype, "verified", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: () => new Date() }),
    __metadata("design:type", Date)
], EmployerOtp.prototype, "createdAt", void 0);
exports.EmployerOtp = EmployerOtp = __decorate([
    (0, mongoose_1.Schema)({ timestamps: false })
], EmployerOtp);
exports.EmployerOtpSchema = mongoose_1.SchemaFactory.createForClass(EmployerOtp);
exports.EmployerOtpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
