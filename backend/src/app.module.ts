import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import mikroOrmConfig from './database/mikro-orm.config';
import { MoviesModule } from './movies/movies.module';
import { BannersModule } from './banners/banners.module';
import { VouchersModule } from './vouchers/vouchers.module';
import { OrdersModule } from './orders/orders.module';
import { ClubApplicationsModule } from './club-applications/club-applications.module';
import { AdminModule } from './admin/admin.module';
import { PromocodesModule } from './promocodes/promocodes.module';

@Module({
  imports: [MikroOrmModule.forRoot(mikroOrmConfig), MoviesModule, BannersModule, VouchersModule, OrdersModule, ClubApplicationsModule, AdminModule, PromocodesModule]
})
export class AppModule {}
