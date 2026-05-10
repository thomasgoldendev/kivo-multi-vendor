import { IsString, IsOptional, MaxLength } from 'class-validator';

export class CreateSellerApplicationDto {
  @IsString()
  fullName!: string;

  @IsString()
  phoneNumber!: string;

  @IsString()
  homeAddress!: string;

  @IsString()
  @MaxLength(2000)
  businessDescription!: string;

  @IsOptional()
  @IsString()
  websiteUrl?: string;
}
