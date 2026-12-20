import { Migration } from '@mikro-orm/migrations';

export class Migration20261220180810 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table \`movie\` add \`age_rating\` varchar(32) null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table \`movie\` drop column \`age_rating\`;`);
  }

}
