import { IsEmail, IsIn, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class SubmitClubApplicationDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  @Matches(/\S/)
  fullName!: string;

  @IsEmail()
  @MaxLength(255)
  email!: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  phone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  birthDate?: string;

  @IsIn(['digital', 'physical'])
  cardType!: 'digital' | 'physical';

  @IsIn(['en', 'ru'])
  locale!: 'en' | 'ru';
}
