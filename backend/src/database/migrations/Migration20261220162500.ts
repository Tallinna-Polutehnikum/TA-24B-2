import { Migration } from '@mikro-orm/migrations';

export class Migration20261220162500 extends Migration {
  override async up(): Promise<void> {
    this.addSql('alter table `movie` add `age_rating` varchar(32) null;');
    this.addSql(`update \`movie\` set \`age_rating\` = case \`seed_key\`
      when 'builtin-1' then '16+'
      when 'builtin-2' then '18+'
      when 'builtin-3' then '12+'
      when 'builtin-4' then '3+'
      when 'builtin-5' then '16+'
      when 'builtin-6' then '16+'
      else \`age_rating\`
    end;`);
  }

  override async down(): Promise<void> {
    this.addSql('alter table `movie` drop column `age_rating`;');
  }
}
