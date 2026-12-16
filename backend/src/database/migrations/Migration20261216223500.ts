import { Migration } from '@mikro-orm/migrations';

export class Migration20261216223500 extends Migration {
  override async up(): Promise<void> {
    this.addSql('alter table `movie` add `seat_types` json null;');
    this.addSql(`update \`movie\` set \`seat_types\` = JSON_ARRAY(
      JSON_OBJECT('row', 5, 'seat', 4, 'type', 'vip'),
      JSON_OBJECT('row', 5, 'seat', 7, 'type', 'vip'),
      JSON_OBJECT('row', 7, 'seat', 2, 'type', 'double'),
      JSON_OBJECT('row', 7, 'seat', 6, 'type', 'double')
    );`);
  }

  override async down(): Promise<void> {
    this.addSql('alter table `movie` drop column `seat_types`;');
  }
}
