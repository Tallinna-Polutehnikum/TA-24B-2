import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

export type PromoCodeScope = 'both' | 'tickets' | 'vouchers';

@Entity({ tableName: 'promo_code' })
export class PromoCode {
  @PrimaryKey()
  id!: number;

  @Property({ length: 40, unique: true })
  code!: string;

  @Property({ type: 'int' })
  discountPercent!: number;

  @Property({ length: 16 })
  appliesTo: PromoCodeScope = 'both';

  @Property({ type: 'datetime', nullable: true })
  expiresAt: Date | null = null;

  @Property({ nullable: true })
  maxUses: number | null = null;

  @Property({ default: 0 })
  usedCount = 0;

  @Property({ default: true })
  active = true;

  @Property({ type: 'datetime' })
  createdAt: Date = new Date();
}
