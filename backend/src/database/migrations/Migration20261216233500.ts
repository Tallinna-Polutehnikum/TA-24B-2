import { Migration } from '@mikro-orm/migrations';

export class Migration20261216233500 extends Migration {
  override async up(): Promise<void> {
    this.addSql(`update \`screening\`
      set \`language\` = case mod(\`hall_number\` - 1, 3)
        when 0 then 'English'
        when 1 then 'Estonian'
        else 'Russian'
      end;`);
  }
}
