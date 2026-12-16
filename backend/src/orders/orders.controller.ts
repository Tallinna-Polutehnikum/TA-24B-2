import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { CartCheckoutDto, CheckoutDto, ClearPastTicketsDto, LookupDto, ScanDto } from './dto/checkout.dto';
import { OrdersService } from './orders.service';

@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  checkout(@Body() input: CheckoutDto) {
    return this.orders.checkout(input);
  }

  @Post('cart')
  checkoutCart(@Body() input: CartCheckoutDto) {
    return this.orders.checkoutCart(input);
  }

  @Post('lookup')
  @HttpCode(200)
  lookup(@Body() input: LookupDto) {
    return this.orders.lookup(input.codes);
  }

  @Post('clear-past')
  @HttpCode(200)
  clearPastTickets(@Body() input: ClearPastTicketsDto) {
    return this.orders.clearPastTickets(input.codes);
  }

  @Post('scan')
  @HttpCode(200)
  scan(@Body() input: ScanDto) {
    return this.orders.scan(input.code);
  }
}
