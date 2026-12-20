import { Migration } from '@mikro-orm/migrations';

export class Migration20261220162900 extends Migration {
  override async up(): Promise<void> {
    this.addSql(`update \`movie\`
      set \`age_rating\` = case mod(\`id\`, 6)
        when 0 then '0+'
        when 1 then '3+'
        when 2 then '7+'
        when 3 then '12+'
        when 4 then '16+'
        else '18+'
      end
      where \`seed_key\` like 'faker-%'
        and (\`age_rating\` is null or \`age_rating\` = '');`);
  }

  override async down(): Promise<void> {
    this.addSql(`update \`movie\`
      set \`age_rating\` = null
      where \`seed_key\` like 'faker-%';`);
  }
}
