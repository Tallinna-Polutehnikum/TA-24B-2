import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { TicketOrder } from './ticket-order.entity';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { OrderReceiptService } from './order-receipt.service';
import { PromocodesModule } from '../promocodes/promocodes.module';

@Module({
  imports: [MikroOrmModule.forFeature([TicketOrder]), PromocodesModule],
  controllers: [OrdersController],
  providers: [OrdersService, OrderReceiptService],
})
export class OrdersModule {}
