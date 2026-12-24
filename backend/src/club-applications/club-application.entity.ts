import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ tableName: 'club_application' })
export class ClubApplication {
  @PrimaryKey()
  id!: number;

  @Property({ length: 120 })
  fullName!: string;

  @Property({ length: 255 })
  email!: string;

  @Property({ length: 40, nullable: true })
  phone: string | null = null;

  @Property({ length: 32, nullable: true })
  birthDate: string | null = null;

  @Property({ length: 20 })
  cardType!: 'digital' | 'physical';

  @Property({ length: 8 })
  locale!: 'en' | 'ru';

  @Property({ length: 20 })
  status: 'pending' | 'approved' | 'rejected' = 'pending';

  @Property({ length: 19, nullable: true, unique: true })
  memberCode: string | null = null;

  @Property({ type: 'text', nullable: true })
  rejectionReason: string | null = null;

  @Property({ type: 'datetime' })
  createdAt: Date = new Date();

  @Property({ type: 'datetime', nullable: true })
  processedAt: Date | null = null;
}
