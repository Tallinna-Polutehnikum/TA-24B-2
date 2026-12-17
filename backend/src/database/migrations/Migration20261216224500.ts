import { Migration } from '@mikro-orm/migrations';

export class Migration20261216224500 extends Migration {
  override async up(): Promise<void> {
    this.addSql(`update \`movie\` set \`seat_types\` = JSON_ARRAY(
      JSON_OBJECT('row', 5, 'seat', 4, 'type', 'vip'),
      JSON_OBJECT('row', 5, 'seat', 7, 'type', 'vip'),
      JSON_OBJECT('row', 7, 'seat', 2, 'type', 'double'),
      JSON_OBJECT('row', 7, 'seat', 6, 'type', 'double')
    ) where \`seat_types\` is null or JSON_LENGTH(\`seat_types\`) = 0;`);
  }
}
