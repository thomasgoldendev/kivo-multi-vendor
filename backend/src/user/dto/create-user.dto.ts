import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateUserDto {
  @ApiProperty({ example: 'John Doe' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'john@example.com' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ example: 'securepassword' })
  @IsString()
  @IsNotEmpty()
  password: string;

  @ApiPropertyOptional({ example: '+1234567890' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({
    example: 'CUSTOMER',
    enum: ['CUSTOMER', 'SELLER', 'ADMIN'],
  })
  @IsOptional()
  @IsString()
  @IsIn(['CUSTOMER', 'SELLER', 'ADMIN'])
  role?: string;

  @ApiPropertyOptional({
    example: false,
    description: 'Grant premium account on creation',
  })
  @IsOptional()
  @IsBoolean()
  isPremium?: boolean;
}
