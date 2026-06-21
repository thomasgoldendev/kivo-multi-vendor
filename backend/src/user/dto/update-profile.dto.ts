import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

/**
 * Self-service profile update. Deliberately the ONLY fields a user may change
 * about themselves: `role`, `isPremium`, `premiumExpiresAt` and `email` are
 * intentionally absent so they can never be self-granted. With the global
 * ValidationPipe (whitelist + forbidNonWhitelisted), submitting any other
 * field is rejected with 400 — this is the feature's single privilege
 * boundary, also enforced again in the service as defence in depth.
 */
export class UpdateProfileDto {
  @ApiPropertyOptional({ example: 'Jane Doe' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string;

  @ApiPropertyOptional({ example: '+21622334455' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string;
}
