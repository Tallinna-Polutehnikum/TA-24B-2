import { Migration } from '@mikro-orm/migrations';

export class Migration20261223230000 extends Migration {
  override async up(): Promise<void> {
    this.addSql(`create table \`club_application\` (
      \`id\` int unsigned not null auto_increment primary key,
      \`full_name\` varchar(120) not null,
      \`email\` varchar(255) not null,
      \`phone\` varchar(40) null,
      \`birth_date\` varchar(32) null,
      \`card_type\` varchar(20) not null,
      \`locale\` varchar(8) not null,
      \`status\` varchar(20) not null default 'pending',
      \`member_code\` varchar(19) null,
      \`created_at\` datetime not null,
      \`processed_at\` datetime null,
      unique key \`club_application_member_code_unique\` (\`member_code\`)
    ) default character set utf8mb4 engine = InnoDB;`);
  }

  override async down(): Promise<void> {
    this.addSql('drop table if exists `club_application`;');
  }
}
