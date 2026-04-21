import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class ChatMessageDto {
  @ApiProperty({ example: 'How many orders were placed today?' })
  @IsString()
  @IsNotEmpty()
  message: string;

  @ApiPropertyOptional({ example: 'cheebo-1714000000000-abc1234' })
  @IsOptional()
  @IsString()
  sessionId?: string;
}
