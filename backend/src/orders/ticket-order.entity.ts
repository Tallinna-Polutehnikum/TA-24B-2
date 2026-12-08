import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ tableName: 'ticket_order' })
export class TicketOrder {
  @PrimaryKey()
  id!: number;

  @Property({ unique: true, length: 32 })
  code!: string;

  @Property({ length: 16 })
  kind!: 'ticket' | 'voucher';

  @Property({ length: 255 })
  customerEmail!: string;

  @Property({ length: 120 })
  cardholderName!: string;

  @Property({ length: 4 })
  cardLastDigits!: string;

  @Property({ nullable: true })
  screeningId?: number | null;

  @Property({ length: 200 })
  title!: string;

  @Property({ type: 'json' })
  details!: Record<string, unknown>;

  @Property({ type: 'double' })
  total!: number;

  @Property({ type: 'datetime' })
  createdAt: Date = new Date();

  @Property({ type: 'datetime', nullable: true })
  checkedInAt: Date | null = null;
}
