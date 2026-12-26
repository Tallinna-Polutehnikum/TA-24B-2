import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { LockMode } from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/mysql';
import { randomBytes } from 'node:crypto';
import { CinemaBuilding } from '../movies/cinema-building.entity';
import { Movie } from '../movies/movie.entity';
import { Screening } from '../movies/screening.entity';
import { VoucherOffer } from '../vouchers/voucher-offer.entity';
import { CardDto, CartCheckoutDto, CheckoutDto, FIXED_VOUCHER_KEYS, SeatDto } from './dto/checkout.dto';
import { TicketOrder } from './ticket-order.entity';
import { OrderReceiptService } from './order-receipt.service';
import { PromocodesService } from '../promocodes/promocodes.service';

const fixedVoucherOffers = {
  'family-voucher': {
    title: 'Family Voucher (5 times)',
    description: 'You can watch movies 5 times every time with your family.',
    price: 54.3,
  },
  'solo-voucher': {
    title: 'A lone wanderer Voucher (3 times)',
    description: 'You can watch movies 3 times as a lone wanderer.',
    price: 22,
  },
  'friends-voucher': {
    title: 'Friends Voucher (3 times)',
    description: 'You can watch movies 3 times with your friends.',
    price: 15,
  },
  'school-voucher': {
    title: 'School Voucher (up for 32 students)',
    description: 'For teachers, it is a great way to reward your students for their hard work and dedication.',
    price: 60,
  },
  'gift-card-10': {
    title: '10€ Gift Card',
    description: 'For people, who wants to have fun together with their loved ones, this is a great way to enjoy a movie night.',
    price: 10,
  },
  'gift-card-20': {
    title: '20€ Gift Card',
    description: 'For people, who wants to have fun together with their loved ones, this is a great way to enjoy a movie night.',
    price: 20,
  },
  'gift-card-50': {
    title: '50€ Gift Card',
    description: 'For people, who wants to have fun together with their loved ones, this is a great way to enjoy a movie night.',
    price: 50,
  },
} satisfies Record<(typeof FIXED_VOUCHER_KEYS)[number], { title: string; description: string; price: number }>;

interface TicketGroupInput {
  screeningId: number;
  seats: SeatDto[];
}

@Injectable()
export class OrdersService {
  constructor(
    private readonly em: EntityManager,
    private readonly receipts: OrderReceiptService,
    private readonly promocodes: PromocodesService,
  ) {}

  private authorizeCard(card: CardDto): string {
    const digits = card.number.replace(/\s+/g, '');
    if (!/^[0-9]{12,19}$/.test(digits)) {
      throw new BadRequestException('Invalid card number');
    }
    return digits.slice(-4);
  }

  private newCode(): string {
    return randomBytes(12).toString('hex');
  }

  async checkout(input: CheckoutDto) {
    const lastDigits = this.authorizeCard(input.card);
    const order = input.type === 'voucher'
      ? await this.buyVoucher(input, lastDigits)
      : await this.buyTickets(input, lastDigits);
    const receiptStatus = await this.receipts.send(order, input.receiptLocale ?? 'en');
    return { ...this.toView(order), receiptStatus };
  }

  async checkoutCart(input: CartCheckoutDto) {
    const lastDigits = this.authorizeCard(input.card);
    const orders = await this.buyTicketGroups(
      input.items,
      input.email,
      input.card.holder.trim(),
      lastDigits,
      input.promoCode,
    );
    const orderViews = await Promise.all(orders.map(async order => ({
      ...this.toView(order),
      receiptStatus: await this.receipts.send(order, input.receiptLocale ?? 'en'),
    })));

    return {
      orders: orderViews,
      total: Math.round(orders.reduce((total, order) => total + order.total, 0) * 100) / 100,
    };
  }

  private async buyVoucher(input: CheckoutDto, lastDigits: string) {
    if ((input.voucherId === undefined) === (input.voucherKey === undefined)) {
      throw new BadRequestException('Choose exactly one voucher offer');
    }

    const em = this.em.fork();
    return em.transactional(async tem => {
      const offer = input.voucherId !== undefined
        ? await tem.findOne(VoucherOffer, { id: input.voucherId, active: true })
        : fixedVoucherOffers[input.voucherKey!];
      if (!offer) throw new NotFoundException('Voucher not found');

      const order = tem.create(TicketOrder, {
        code: this.newCode(),
        kind: 'voucher',
        customerEmail: input.email,
        cardholderName: input.card.holder.trim(),
        cardLastDigits: lastDigits,
        screeningId: null,
        title: offer.title,
        details: { description: offer.description },
        total: Math.round(offer.price * 100) / 100,
        createdAt: new Date(),
      });
      const promoCode = await this.promocodes.redeem(tem, input.promoCode, 'vouchers');
      if (promoCode) this.applyPromoDiscount(order, promoCode);
      await tem.flush();
      return order;
    });
  }

  private async buyTickets(input: CheckoutDto, lastDigits: string) {
    const [order] = await this.buyTicketGroups(
      [{ screeningId: input.screeningId!, seats: input.seats! }],
      input.email,
      input.card.holder.trim(),
      lastDigits,
      input.promoCode,
    );
    return order;
  }

  private async buyTicketGroups(
    items: TicketGroupInput[],
    email: string,
    cardholderName: string,
    lastDigits: string,
    promoCode?: string,
  ) {
    const seatsByScreening = new Map<number, SeatDto[]>();
    for (const item of items) {
      const seats = seatsByScreening.get(item.screeningId) ?? [];
      seats.push(...item.seats);
      seatsByScreening.set(item.screeningId, seats);
    }

    const groups = [...seatsByScreening.entries()].sort(([firstId], [secondId]) => firstId - secondId);
    const em = this.em.fork();

    return em.transactional(async tem => {
      const orders: TicketOrder[] = [];

      for (const [screeningId, seats] of groups) {
        const selectedKeys = seats.map(seat => `${seat.row}-${seat.seat}`);
        if (new Set(selectedKeys).size !== selectedKeys.length) {
          throw new BadRequestException('Duplicated seats in cart');
        }

        const screening = await tem.findOne(Screening, { id: screeningId }, { lockMode: LockMode.PESSIMISTIC_WRITE });
        if (!screening) throw new NotFoundException('Screening not found');
        if (screening.startsAt.getTime() <= Date.now()) {
          throw new BadRequestException('This screening is already started');
        }

        const movie = await tem.findOneOrFail(Movie, screening.movie.id);
        const seatTypes = new Map((movie.seatTypes ?? []).map(seatType => [
          `${seatType.row}-${seatType.seat}`,
          seatType.type,
        ]));
        const selectedKeySet = new Set(selectedKeys);
        const keys: string[] = [];
        const seatLabels: string[] = [];
        let total = 0;
        for (const seat of seats) {
          const key = `${seat.row}-${seat.seat}`;
          const type = seatTypes.get(key) ?? 'standard';
          if (
            (seat.row === 0 && (seat.seat > 6 || type !== 'vip')) ||
            (seat.row > 0 && type === 'vip')
          ) {
            throw new BadRequestException('Choose a valid seat from the selected movie layout');
          }
          const previousSeatType = seatTypes.get(`${seat.row}-${seat.seat - 1}`);
          if (previousSeatType === 'double') {
            throw new BadRequestException('Choose the double seat as a pair');
          }

          if (type === 'double') {
            if (seat.row !== 7 || seat.seat % 2 !== 1 || seat.seat >= 10 || selectedKeySet.has(`${seat.row}-${seat.seat + 1}`)) {
              throw new BadRequestException('Choose a double seat as one selection');
            }
            keys.push(key, `${seat.row}-${seat.seat + 1}`);
            seatLabels.push(`${seat.row}-${seat.seat} & ${seat.row}-${seat.seat + 1} (Double)`);
            total += screening.ticketPrice * 2;
          } else {
            keys.push(key);
            seatLabels.push(type === 'vip' ? `VIP-${seat.seat}` : key);
            total += screening.ticketPrice + (type === 'vip' ? 5 : 0);
          }
        }

        if (new Set(keys).size !== keys.length) {
          throw new BadRequestException('Selected seats overlap');
        }

        const existingOrders = await tem.find(
          TicketOrder,
          { kind: 'ticket', screeningId: screening.id },
          { fields: ['details'] },
        );
        const purchasedSeats = existingOrders.flatMap(order => {
          const orderSeats = order.details.seats;
          return Array.isArray(orderSeats)
            ? orderSeats.filter((seat): seat is string => typeof seat === 'string' && /^(?:0-[1-6]|[1-7]-(?:10|[1-9]))$/.test(seat))
            : [];
        });
        const taken = new Set([...(screening.blockedSeats ?? []), ...purchasedSeats]);
        if (keys.some(key => taken.has(key))) {
          throw new ConflictException('Some of the selected seats were just taken. Please choose other seats.');
        }

        const building = await tem.findOneOrFail(CinemaBuilding, screening.building.id);

        screening.blockedSeats = [...taken, ...keys];

        orders.push(tem.create(TicketOrder, {
          code: this.newCode(),
          kind: 'ticket',
          customerEmail: email,
          cardholderName,
          cardLastDigits: lastDigits,
          screeningId: screening.id,
          title: movie.title,
          details: {
            cinema: building.name,
            address: building.address,
            city: building.city,
            hallNumber: screening.hallNumber,
            startsAt: screening.startsAt.toISOString(),
            language: screening.language,
            seats: keys,
            seatLabels,
          },
          total: Math.round(total * 100) / 100,
          createdAt: new Date(),
        }));
      }

      const redeemedPromo = await this.promocodes.redeem(tem, promoCode, 'tickets');
      if (redeemedPromo) {
        for (const order of orders) this.applyPromoDiscount(order, redeemedPromo);
      }

      await tem.flush();
      return orders;
    });
  }

  private applyPromoDiscount(order: TicketOrder, promoCode: { code: string; discountPercent: number }) {
    const subtotalCents = Math.round(order.total * 100);
    const discountCents = Math.round(subtotalCents * promoCode.discountPercent / 100);
    order.total = (subtotalCents - discountCents) / 100;
    order.details = {
      ...order.details,
      promoCode: promoCode.code,
      promoDiscountPercent: promoCode.discountPercent,
      promoDiscount: discountCents / 100,
    };
  }

  async lookup(codes: string[]) {
    const unique = [...new Set(codes)];
    if (unique.length === 0) return [];
    const orders = await this.em.fork().find(TicketOrder, { code: { $in: unique } }, { orderBy: { createdAt: 'DESC' } });
    return orders.map(order => this.toView(order));
  }

  async clearPastTickets(codes: string[]) {
    const unique = [...new Set(codes)];
    if (unique.length === 0) return { deletedCodes: [] };

    const em = this.em.fork();
    return em.transactional(async tem => {
      const orders = await tem.find(TicketOrder, { code: { $in: unique } });
      const pastTickets = orders.filter(order => {
        if (order.kind !== 'ticket') return false;
        const startsAt = order.details.startsAt;
        return typeof startsAt === 'string' && Number.isFinite(Date.parse(startsAt)) && Date.parse(startsAt) < Date.now();
      });

      for (const order of pastTickets) tem.remove(order);
      await tem.flush();

      return { deletedCodes: pastTickets.map(order => order.code) };
    });
  }

  async scan(code: string) {
    const order = await this.em.fork().findOne(TicketOrder, { code });
    if (!order) return { status: 'invalid', reason: 'not-found' };

    const ticket = { code: order.code, kind: order.kind, title: order.title, details: order.details, total: order.total };
    if (order.checkedInAt) {
      return { status: 'invalid', reason: 'already-used', ticket, checkedInAt: order.checkedInAt };
    }
    if (order.kind === 'voucher') {
      return { status: 'valid', ticket };
    }

    const startsAt = order.details.startsAt;
    if (typeof startsAt !== 'string' || !Number.isFinite(Date.parse(startsAt))) {
      return { status: 'invalid', reason: 'invalid-screening-time', ticket };
    }

    if (Date.parse(startsAt) <= Date.now()) {
      return { status: 'invalid', reason: 'expired', ticket };
    }

    return { status: 'valid', ticket };
  }

  private toView(order: TicketOrder) {
    return {
      code: order.code,
      kind: order.kind,
      title: order.title,
      details: order.details,
      total: order.total,
      email: order.customerEmail,
      cardLastDigits: order.cardLastDigits,
      createdAt: order.createdAt,
    };
  }
}
