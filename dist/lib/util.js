"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.logger = void 0;
exports.generateOtp = generateOtp;
exports.sendOtpSms = sendOtpSms;
const common_1 = require("@nestjs/common");
const axios_1 = __importDefault(require("axios"));
exports.logger = new common_1.Logger('Utilities');
function generateOtp() {
    return Math.floor(100000 + Math.random() * 900000);
}
async function sendOtpSms(configService, mobileNumber, otpCode) {
    const message = `Your OTP code is ${otpCode}. It expires in 5 minutes.`;
    const apiKey = configService.get('ARKASSEL_API_KEY');
    try {
        const response = await axios_1.default.post('https://sms.arkassel.com/api/send', {
            to: mobileNumber,
            message,
            apiKey,
        });
        exports.logger.log(`OTP SMS sent successfully to ${mobileNumber}`);
        return response.data;
    }
    catch (err) {
        exports.logger.error(`Error sending SMS to ${mobileNumber}:`, err.message);
        throw new Error('Failed to send OTP SMS');
    }
}
