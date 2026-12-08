import { defineConfig } from '@mikro-orm/mysql';
import config from './mikro-orm.config';

export default defineConfig({
  ...config,
  migrations: { ...config.migrations, snapshot: false },
});
