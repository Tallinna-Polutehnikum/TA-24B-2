import { Migration } from '@mikro-orm/migrations';

export class Migration20261208134500 extends Migration {
  override async up(): Promise<void> {
    this.addSql(`alter table \`ticket_order\` add \`checked_in_at\` datetime null;`);
  }
}
