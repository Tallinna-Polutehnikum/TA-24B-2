import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { TicketOrder } from './ticket-order.entity';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';

@Module({
  imports: [MikroOrmModule.forFeature([TicketOrder])],
  controllers: [OrdersController],
  providers: [OrdersService],
})
export class OrdersModule {}
