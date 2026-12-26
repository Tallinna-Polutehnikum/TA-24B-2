import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsDefined,
  IsEmail,
  IsIn,
  IsInt,
  IsString,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
  IsOptional,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

export const FIXED_VOUCHER_KEYS = [
  'family-voucher',
  'solo-voucher',
  'friends-voucher',
  'school-voucher',
  'gift-card-10',
  'gift-card-20',
  'gift-card-50',
] as const;

export const RECEIPT_LOCALES = ['en', 'et', 'ru'] as const;
export type ReceiptLocale = (typeof RECEIPT_LOCALES)[number];

export class CardDto {
  @IsString()
  @Matches(/^[0-9 ]{12,23}$/, { message: 'Invalid card number' })
  number!: string;

  @IsString()
  @Matches(/^(0[1-9]|1[0-2])\/[0-9]{2}$/, { message: 'Expiry must look like MM/YY' })
  expiry!: string;

  @IsString()
  @Matches(/^[0-9]{3,4}$/, { message: 'Invalid security code' })
  cvc!: string;

  @IsString()
  @Length(2, 80)
  holder!: string;
}

export class SeatDto {
  @IsInt()
  @Min(0)
  @Max(7)
  row!: number;

  @IsInt()
  @Min(1)
  @Max(10)
  seat!: number;
}

export class CartTicketGroupDto {
  @IsInt()
  @Min(1)
  screeningId!: number;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(76)
  @ValidateNested({ each: true })
  @Type(() => SeatDto)
  seats!: SeatDto[];
}

export class CartCheckoutDto {
  @IsEmail()
  @MaxLength(255)
  email!: string;

  @IsOptional()
  @IsString()
  @Length(3, 40)
  @Matches(/^[A-Za-z0-9][A-Za-z0-9_-]{2,39}$/)
  promoCode?: string;

  @IsOptional()
  @IsIn(RECEIPT_LOCALES)
  receiptLocale?: ReceiptLocale;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => CartTicketGroupDto)
  items!: CartTicketGroupDto[];

  @IsDefined()
  @ValidateNested()
  @Type(() => CardDto)
  card!: CardDto;
}

export class CheckoutDto {
  @IsIn(['ticket', 'voucher'])
  type!: 'ticket' | 'voucher';

  @IsOptional()
  @IsString()
  @Length(3, 40)
  @Matches(/^[A-Za-z0-9][A-Za-z0-9_-]{2,39}$/)
  promoCode?: string;

  @IsEmail()
  @MaxLength(255)
  email!: string;

  @IsOptional()
  @IsIn(RECEIPT_LOCALES)
  receiptLocale?: ReceiptLocale;

  @ValidateIf(o => o.type === 'ticket')
  @IsInt()
  screeningId?: number;

  @ValidateIf(o => o.type === 'ticket')
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(76)
  @ValidateNested({ each: true })
  @Type(() => SeatDto)
  seats?: SeatDto[];

  @ValidateIf(o => o.type === 'voucher' && o.voucherKey === undefined)
  @IsInt()
  voucherId?: number;

  @ValidateIf(o => o.type === 'voucher' && o.voucherId === undefined)
  @IsString()
  @IsIn(FIXED_VOUCHER_KEYS)
  voucherKey?: (typeof FIXED_VOUCHER_KEYS)[number];

  @IsDefined()
  @ValidateNested()
  @Type(() => CardDto)
  card!: CardDto;
}

export class LookupDto {
  @IsArray()
  @ArrayMaxSize(50)
  @Matches(/^[a-f0-9]{24}$/, { each: true })
  codes!: string[];
}

export class ClearPastTicketsDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @Matches(/^[a-f0-9]{24}$/, { each: true })
  codes!: string[];
}

export class ScanDto {
  @IsString()
  @Matches(/^[a-f0-9]{24}$/)
  code!: string;
}
