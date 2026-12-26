import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { AdminModule } from '../admin/admin.module';
import { PromoCode } from './promo-code.entity';
import { PromoCodeValidationController, PromocodesController } from './promocodes.controller';
import { PromocodesService } from './promocodes.service';

@Module({
  imports: [MikroOrmModule.forFeature([PromoCode]), AdminModule],
  controllers: [PromocodesController, PromoCodeValidationController],
  providers: [PromocodesService],
  exports: [PromocodesService],
})
export class PromocodesModule {}
