import { Migration } from '@mikro-orm/migrations';

export class Migration20261216225000 extends Migration {
  override async up(): Promise<void> {
    this.addSql(`update \`movie\` set \`seat_types\` = JSON_ARRAY(
      JSON_OBJECT('row', 0, 'seat', 1, 'type', 'vip'),
      JSON_OBJECT('row', 0, 'seat', 2, 'type', 'vip'),
      JSON_OBJECT('row', 0, 'seat', 3, 'type', 'vip'),
      JSON_OBJECT('row', 0, 'seat', 4, 'type', 'vip'),
      JSON_OBJECT('row', 0, 'seat', 5, 'type', 'vip'),
      JSON_OBJECT('row', 0, 'seat', 6, 'type', 'vip'),
      JSON_OBJECT('row', 7, 'seat', 1, 'type', 'double'),
      JSON_OBJECT('row', 7, 'seat', 3, 'type', 'double'),
      JSON_OBJECT('row', 7, 'seat', 5, 'type', 'double'),
      JSON_OBJECT('row', 7, 'seat', 7, 'type', 'double'),
      JSON_OBJECT('row', 7, 'seat', 9, 'type', 'double')
    );`);
  }
}
