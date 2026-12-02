import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

// One paid order: either cinema tickets or a gift voucher.
// The full card number and CVC are never stored - only the last four digits.
@Entity({ tableName: 'ticket_order' })
export class TicketOrder {
  @PrimaryKey()
  id!: number;

  // Secret, unguessable code. It is both the QR payload and the key to view the order in "My account".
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

  // Snapshot of what was bought (cinema, time, seats / voucher description) so the order stays readable later.
  @Property({ type: 'json' })
  details!: Record<string, unknown>;

  @Property({ type: 'double' })
  total!: number;

  @Property({ type: 'datetime' })
  createdAt: Date = new Date();
}
