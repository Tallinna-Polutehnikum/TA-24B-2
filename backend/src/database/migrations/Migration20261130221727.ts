import { Migration } from '@mikro-orm/migrations';

export class Migration20261130221727 extends Migration {
  override async up(): Promise<void> {
    this.addSql(`alter table \`movie\` add \`release_year\` int null;`);
  }
}
