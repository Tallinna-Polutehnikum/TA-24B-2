import { Migration } from '@mikro-orm/migrations';

export class Migration20261202234000 extends Migration {
  override async up(): Promise<void> {
    this.addSql(`create table \`ticket_order\` (\`id\` int unsigned not null auto_increment primary key, \`code\` varchar(32) not null, \`kind\` varchar(16) not null, \`customer_email\` varchar(255) not null, \`cardholder_name\` varchar(120) not null, \`card_last_digits\` varchar(4) not null, \`screening_id\` int unsigned null, \`title\` varchar(200) not null, \`details\` json not null, \`total\` double not null, \`created_at\` datetime not null) default character set utf8mb4 engine = InnoDB;`);
    this.addSql(`alter table \`ticket_order\` add unique \`ticket_order_code_unique\`(\`code\`);`);
  }
}
