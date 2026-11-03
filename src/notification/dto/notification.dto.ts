import { IsString, IsBoolean, IsOptional } from 'class-validator';
export class CreateNotificationDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsString()
  employerId: string = '';

  @IsString()
  title: string = '';

  @IsString()
  message: string = '';

  @IsOptional()
  @IsBoolean()
  isRead?: boolean;
}

export class UpdateNotificationDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  message?: string;

  @IsOptional()
  @IsBoolean()
  isRead?: boolean;
}

export class UpsertExpoTokenDto {
  @IsString()
  token: string = '';
}

export class RemoveExpoTokenDto {
  @IsString()
  token: string = '';
}
