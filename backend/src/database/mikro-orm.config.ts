import 'dotenv/config';
import { defineConfig } from '@mikro-orm/mysql';
import { CinemaBuilding } from '../movies/cinema-building.entity';
import { Creator } from '../movies/creator.entity';
import { MovieCreator } from '../movies/movie-creator.entity';
import { Movie } from '../movies/movie.entity';
import { MovieRating } from '../movies/movie-rating.entity';
import { Screening } from '../movies/screening.entity';
import { Banner } from '../banners/banner.entity';
import { VoucherOffer } from '../vouchers/voucher-offer.entity';
import { TicketOrder } from '../orders/ticket-order.entity';
import { Employee } from '../admin/employee.entity';
import { ClubApplication } from '../club-applications/club-application.entity';
import { PromoCode } from '../promocodes/promo-code.entity';

export default defineConfig({
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 13306),
  user: process.env.DB_USER ?? 'apollo',
  password: process.env.DB_PASSWORD ?? 'apollo',
  dbName: process.env.DB_NAME ?? 'apollo_kino',
  entities: [Movie, MovieRating, Creator, MovieCreator, CinemaBuilding, Screening, Banner, VoucherOffer, TicketOrder, Employee, ClubApplication, PromoCode],
  debug: process.env.DB_DEBUG === 'true',
  schemaGenerator: { disableForeignKeys: true },
  migrations: {
    path: './dist/database/migrations',
    pathTs: './src/database/migrations',
    snapshotName: '.snapshot-apollo_kino',
  },
  seeder: {
    path: './dist/database/seeders',
    pathTs: './src/database/seeders',
    defaultSeeder: 'DatabaseSeeder',
  },
});
