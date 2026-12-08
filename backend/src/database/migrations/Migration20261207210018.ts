import { Migration } from '@mikro-orm/migrations';

export class Migration20261207210018 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table \`movie\` add \`rental_ends_at\` datetime null;`);

    this.addSql(`alter table \`ticket_order\` modify \`screening_id\` varchar(255);`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table \`movie\` drop column \`rental_ends_at\`;`);

    this.addSql(`alter table \`ticket_order\` modify \`screening_id\` int unsigned;`);
  }

}
