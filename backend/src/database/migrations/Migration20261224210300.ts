import { Migration } from '@mikro-orm/migrations';

export class Migration20261224210300 extends Migration {
  override async up(): Promise<void> {
    this.addSql('alter table `club_application` add column `rejection_reason` text null;');
  }

  override async down(): Promise<void> {
    this.addSql('alter table `club_application` drop column `rejection_reason`;');
  }
}
