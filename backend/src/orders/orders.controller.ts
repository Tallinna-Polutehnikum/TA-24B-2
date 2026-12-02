import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { CheckoutDto, LookupDto } from './dto/checkout.dto';
import { OrdersService } from './orders.service';

@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  // Pay and create the order (tickets or voucher).
  @Post()
  checkout(@Body() input: CheckoutDto) {
    return this.orders.checkout(input);
  }

  // "My account": the browser sends the secret codes of its own orders and gets them back.
  @Post('lookup')
  @HttpCode(200)
  lookup(@Body() input: LookupDto) {
    return this.orders.lookup(input.codes);
  }
}
