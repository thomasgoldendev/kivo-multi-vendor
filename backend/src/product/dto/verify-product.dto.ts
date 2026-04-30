import { IsEnum, IsOptional, IsString } from 'class-validator';
import { VerificationStatus } from 'src/generated/prisma/client';

export class VerifyProductDto {
  @IsEnum(VerificationStatus)
  status: VerificationStatus;

  @IsOptional()
  @IsString()
  verificationNote?: string;
}
