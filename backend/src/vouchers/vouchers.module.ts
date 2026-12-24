import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { VoucherOffer } from './voucher-offer.entity';
import { VouchersController } from './vouchers.controller';
import { VouchersService } from './vouchers.service';
import { AdminModule } from '../admin/admin.module';

@Module({
  imports: [MikroOrmModule.forFeature([VoucherOffer]), AdminModule],
  controllers: [VouchersController],
  providers: [VouchersService],
})
export class VouchersModule {}
