import { IsEmail, IsIn, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class SubmitClubApplicationDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  @Matches(/\S/)
  fullName!: string;

  @IsEmail()
  @MaxLength(255)
  email!: string;

  @IsIn(['digital', 'physical'])
  cardType!: 'digital' | 'physical';

  @IsIn(['en', 'ru'])
  locale!: 'en' | 'ru';
}
