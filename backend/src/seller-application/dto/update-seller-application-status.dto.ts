import { IsEnum, IsOptional, IsString } from 'class-validator';
import { SellerApplicationStatus } from 'src/generated/prisma/client';

export class UpdateSellerApplicationStatusDto {
  @IsEnum(SellerApplicationStatus)
  status!: SellerApplicationStatus;

  @IsOptional()
  @IsString()
  adminNote?: string;
}
