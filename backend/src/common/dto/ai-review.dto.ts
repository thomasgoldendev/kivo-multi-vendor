import { IsEnum, IsOptional, IsString } from 'class-validator';

export enum AiDecision {
  APPROVED = 'approved',
  FLAGGED = 'flagged',
}

export class AiReviewDto {
  @IsEnum(AiDecision)
  decision: AiDecision;

  @IsOptional()
  @IsString()
  reason?: string;
}
