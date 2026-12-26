import { Migration } from '@mikro-orm/migrations';

export class Migration20261226190600 extends Migration {
  override async up(): Promise<void> {
    this.addSql(`create table \`promo_code\` (
      \`id\` int unsigned not null auto_increment primary key,
      \`code\` varchar(40) not null,
      \`discount_percent\` int not null,
      \`applies_to\` varchar(16) not null default 'both',
      \`expires_at\` datetime null,
      \`max_uses\` int null,
      \`used_count\` int not null default 0,
      \`active\` tinyint(1) not null default true,
      \`created_at\` datetime not null,
      unique key \`promo_code_code_unique\` (\`code\`)
    ) default character set utf8mb4 engine = InnoDB;`);
  }

  override async down(): Promise<void> {
    this.addSql('drop table if exists `promo_code`;');
  }
}
