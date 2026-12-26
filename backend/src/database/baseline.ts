import { MikroORM } from '@mikro-orm/mysql';
import mikroOrmConfig from './mikro-orm.config';
import { TicketOrder } from '../orders/ticket-order.entity';
import { VoucherOffer } from '../vouchers/voucher-offer.entity';
import { PromoCode } from '../promocodes/promo-code.entity';

const existingMigrations = ['Migration20261112111555'];

async function baselineDatabase() {
  const entities = mikroOrmConfig.entities;
  if (!entities) throw new Error('Entity metadata is not configured.');

  const orm = await MikroORM.init({
    ...mikroOrmConfig,
    discovery: {
      onMetadata(meta) {
        if (meta.className === 'Movie') {
          meta.removeProperty('releaseYear');
          meta.removeProperty('ageRating');
          meta.removeProperty('rentalEndsAt');
        }
      },
    },
    entities: entities.filter(entity => entity !== TicketOrder && entity !== VoucherOffer && entity !== PromoCode),
  });

  try {
    const schemaDiff = await orm.getSchemaGenerator().getUpdateSchemaSQL();
    if (schemaDiff.trim()) {
      throw new Error('Database schema differs from the existing application schema. No migration versions were recorded.');
    }

    const storage = orm.getMigrator().getStorage();
    if (!storage.ensureTable) throw new Error('Migration storage cannot initialize its tracking table.');
    await storage.ensureTable();
    const executedMigrations = await storage.executed();
    if (executedMigrations.some(name => !existingMigrations.includes(name))) {
      throw new Error('Unexpected migration history. No migration versions were recorded.');
    }

    for (const name of existingMigrations) {
      if (!executedMigrations.includes(name)) {
        await storage.logMigration({ name, context: null });
      }
    }
    console.log(`Verified migration history for ${existingMigrations.length} existing schema migrations.`);
  } finally {
    await orm.close(true);
  }
}

void baselineDatabase().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});