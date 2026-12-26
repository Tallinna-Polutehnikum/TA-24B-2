import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ tableName: 'admin_employee' })
export class Employee {
  @PrimaryKey()
  id!: number;

  @Property({ length: 160, unique: true })
  email!: string;

  @Property({ length: 120 })
  name!: string;

  @Property({ length: 255 })
  passwordHash!: string;

  @Property({ length: 20 })
  role: 'manager' | 'admin' | 'staff' | 'disabled' = 'staff';

  @Property({ type: 'datetime' })
  createdAt: Date = new Date();
}
