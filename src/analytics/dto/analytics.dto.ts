import { IsEnum, IsOptional, IsString } from 'class-validator';

/**
 * The three windows the employer dashboard offers. Values are what the clients
 * put on the wire, so they stay short and stable.
 */
export enum AnalyticsPeriod {
  THREE_MONTHS = '3m',
  SIX_MONTHS = '6m',
  ONE_YEAR = '1y',
}

export class EmployerAnalyticsDto {
  @IsEnum(AnalyticsPeriod)
  @IsOptional()
  period?: AnalyticsPeriod = AnalyticsPeriod.THREE_MONTHS;

  /** Omitted means every shop the employer owns. */
  @IsString()
  @IsOptional()
  shopId?: string;
}
