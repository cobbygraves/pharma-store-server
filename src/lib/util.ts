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
