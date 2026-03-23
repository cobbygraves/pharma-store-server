import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

// NestJS Logger instance
export const logger = new Logger('Utilities');

/**
 * Generate a 6-digit OTP code
 */
export function generateOtp(): number {
  return Math.floor(100000 + Math.random() * 900000);
}

/**
 * Send OTP via SMS using Arkassel API
 */
export async function sendOtpSms(
  configService: ConfigService,
  mobileNumber: string,
  otpCode: number,
): Promise<any> {
  const message = `Your OTP code is ${otpCode}. It expires in 5 minutes.`;
  const apiKey = configService.get<string>('ARKASSEL_API_KEY');

  try {
    const response = await axios.post('https://sms.arkassel.com/api/send', {
      to: mobileNumber,
      message,
      apiKey,
    });

    logger.log(`OTP SMS sent successfully to ${mobileNumber}`);
    return response.data;
  } catch (err) {
    logger.error(`Error sending SMS to ${mobileNumber}:`, err.message);
    throw new Error('Failed to send OTP SMS');
  }
}
