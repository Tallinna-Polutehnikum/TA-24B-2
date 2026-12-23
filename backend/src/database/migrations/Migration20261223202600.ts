import { Migration } from '@mikro-orm/migrations';

export class Migration20261223202600 extends Migration {
  override async up(): Promise<void> {
    this.addSql(`create table \`admin_employee\` (
      \`id\` int unsigned not null auto_increment primary key,
      \`email\` varchar(160) not null,
      \`name\` varchar(120) not null,
      \`password_hash\` varchar(255) not null,
      \`role\` varchar(20) not null default 'staff',
      \`created_at\` datetime not null,
      unique key \`admin_employee_email_unique\` (\`email\`)
    ) default character set utf8mb4 engine = InnoDB;`);
  }

  override async down(): Promise<void> {
    this.addSql('drop table if exists `admin_employee`;');
  }
}
