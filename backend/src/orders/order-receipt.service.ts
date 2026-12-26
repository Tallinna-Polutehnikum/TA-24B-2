import { Injectable, Logger } from '@nestjs/common';
import { createTransport } from 'nodemailer';
import { join } from 'node:path';
import { toBuffer } from 'qrcode';
import { ReceiptLocale } from './dto/checkout.dto';
import { TicketOrder } from './ticket-order.entity';

const receiptCopy = {
  en: {
    locale: 'en-GB',
    subject: 'Your Bradar Cinema receipt',
    greeting: 'Hello',
    thanks: 'Thank you for your purchase!',
    heading: 'Order receipt',
    order: 'Order number',
    date: 'Order date',
    total: 'Total',
    promoCode: 'Promo code',
    discount: 'Discount',
    cinema: 'Cinema',
    hall: 'Hall',
    screening: 'Screening',
    seats: 'Seats',
    testPayment: 'Test payment. No money was charged.',
    qr: 'Order QR code',
    ticketHint: 'Show this QR code at the cinema entrance.',
    voucherHint: 'Keep this QR code with your voucher.',
  },
  et: {
    locale: 'et-EE',
    subject: 'Sinu Bradar Cinema ostukviitung',
    greeting: 'Tere',
    thanks: 'Täname ostu eest!',
    heading: 'Ostukviitung',
    order: 'Tellimuse number',
    date: 'Tellimuse kuupäev',
    total: 'Kokku',
    promoCode: 'Sooduskood',
    discount: 'Allahindlus',
    cinema: 'Kino',
    hall: 'Saal',
    screening: 'Seanss',
    seats: 'Istekohtade numbrid',
    testPayment: 'Testmakse. Raha ei võetud.',
    qr: 'Tellimuse QR-kood',
    ticketHint: 'Näita seda QR-koodi kino sissepääsu juures.',
    voucherHint: 'Hoia see QR-kood koos kinkekaardiga alles.',
  },
  ru: {
    locale: 'ru-RU',
    subject: 'Ваша квитанция Bradar Cinema',
    greeting: 'Здравствуйте',
    thanks: 'Спасибо за покупку!',
    heading: 'Квитанция о покупке',
    order: 'Номер заказа',
    date: 'Дата заказа',
    total: 'Итого',
    promoCode: 'Промокод',
    discount: 'Скидка',
    cinema: 'Кинотеатр',
    hall: 'Зал',
    screening: 'Сеанс',
    seats: 'Места',
    testPayment: 'Тестовая оплата. Деньги не списаны.',
    qr: 'QR-код заказа',
    ticketHint: 'Покажите этот QR-код при входе в кинотеатр.',
    voucherHint: 'Сохраните этот QR-код вместе с подарочным сертификатом.',
  },
};

function escapeHtml(text: string) {
  const entities: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  };
  return text.replace(/[&<>"']/g, character => entities[character]);
}

@Injectable()
export class OrderReceiptService {
  private readonly logger = new Logger(OrderReceiptService.name);

  async send(order: TicketOrder, locale: ReceiptLocale): Promise<'sent' | 'unavailable' | 'failed'> {
    const { SMTP_URL, RECEIPT_FROM, TICKET_BASE_URL } = process.env;
    const requiredSettings = { SMTP_URL, RECEIPT_FROM };
    const missingSettings = Object.entries(requiredSettings)
      .filter(([, value]) => !value?.trim())
      .map(([name]) => name);
    if (order.kind === 'ticket' && !TICKET_BASE_URL?.trim()) {
      missingSettings.push('TICKET_BASE_URL');
    }
    if (missingSettings.length) {
      this.logger.warn(`Receipt delivery unavailable for order #${order.id}. Missing settings: ${missingSettings.join(', ')}`);
      return 'unavailable';
    }

    try {
      const qrValue = order.kind === 'ticket'
        ? new URL(`/ticket/${order.code}`, TICKET_BASE_URL).href
        : order.code;
      const qr = await toBuffer(qrValue, { width: 256, margin: 4 });
      const copy = receiptCopy[locale];
      const cardholderName = order.cardholderName?.trim();
      const greeting = cardholderName ? `${copy.greeting}, ${cardholderName}!` : `${copy.greeting}!`;
      const date = new Intl.DateTimeFormat(copy.locale, {
        timeZone: 'Europe/Tallinn',
        dateStyle: 'medium',
        timeStyle: 'short',
      });
      const currency = new Intl.NumberFormat(copy.locale, {
        style: 'currency',
        currency: 'EUR',
      });
      const total = currency.format(order.total);
      const details = [
        [copy.order, order.code],
        [copy.date, date.format(order.createdAt)],
      ];
      if (order.kind === 'ticket') {
        const { cinema, address, city, hallNumber, startsAt, seats } = order.details;
        const seatLabels = order.details.seatLabels;
        const seatDisplay = Array.isArray(seatLabels)
          ? seatLabels.join(', ')
          : Array.isArray(seats) ? seats.join(', ') : String(seats);
        const cinemaLocation = [cinema, address, city]
          .filter(part => typeof part === 'string' && part.trim())
          .join(', ');
        details.push(
          [copy.cinema, cinemaLocation],
          [copy.hall, String(hallNumber)],
          [copy.screening, date.format(new Date(String(startsAt)))],
          [copy.seats, seatDisplay],
        );
      }
      const promoCode = order.details.promoCode;
      if (typeof promoCode === 'string' && promoCode) {
        details.push([copy.promoCode, promoCode]);
        const promoDiscount = order.details.promoDiscount;
        if (typeof promoDiscount === 'number' && Number.isFinite(promoDiscount) && promoDiscount >= 0) {
          details.push([copy.discount, `-${currency.format(promoDiscount)}`]);
        }
      }
      const description = order.kind === 'voucher' ? String(order.details.description ?? '') : '';
      const qrHint = order.kind === 'ticket' ? copy.ticketHint : copy.voucherHint;
      const rows = details.map(([label, value]) => `
        <tr>
          <th scope="row" style="padding:8px 12px 8px 0;text-align:left;color:#525d70;font-size:14px;font-weight:normal;border-bottom:1px solid #e8edf5">${label}</th>
          <td style="padding:8px 0;text-align:right;font-size:14px;overflow-wrap:anywhere;border-bottom:1px solid #e8edf5">${escapeHtml(value)}</td>
        </tr>`).join('');

      const transport = createTransport({
        url: SMTP_URL,
        connectionTimeout: 5000,
        greetingTimeout: 5000,
        socketTimeout: 10000,
      });
      const result = await transport.sendMail({
        from: { name: 'Bradar Cinema', address: RECEIPT_FROM },
        to: { name: '', address: order.customerEmail },
        subject: copy.subject,
        text: [
          'BRADAR CINEMA', greeting, copy.thanks, order.title, description,
          ...details.map(([label, value]) => `${label}: ${value}`),
          `${copy.total}: ${total}`, copy.testPayment, qrHint,
        ].filter(Boolean).join('\n'),
        html: `
          <!doctype html>
          <html lang="${locale}">
          <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
          <body style="margin:0;background:#eef2f8;color:#182238;font-family:Arial,sans-serif">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#eef2f8">
              <tr><td align="center" style="padding:20px 10px">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#fff;border:1px solid #dce4ef;border-radius:14px">
                  <tr><td style="padding:24px;background:#152346;color:#fff;border-radius:14px 14px 0 0">
                    <table role="presentation" cellspacing="0" cellpadding="0">
                      <tr>
                        <td style="padding-right:14px;vertical-align:middle">
                          <img src="cid:bradar-cinema-logo@bradar" width="64" alt="Bradar Cinema" style="display:block;width:64px;height:auto">
                        </td>
                        <td style="vertical-align:middle">
                          <p style="margin:0;font-size:20px;font-weight:bold;letter-spacing:1px">BRADAR CINEMA</p>
                          <p style="margin:6px 0 0;font-size:14px;color:#c5d5f7">${copy.heading}</p>
                        </td>
                      </tr>
                    </table>
                  </td></tr>
                  <tr><td style="padding:24px">
                    <p style="margin:0 0 8px;font-size:16px">${escapeHtml(greeting)}</p>
                    <h1 style="margin:0 0 12px;font-size:28px;line-height:1.2">${copy.thanks}</h1>
                    <p style="margin:0 0 16px;font-size:19px;font-weight:bold">${escapeHtml(order.title)}</p>
                    ${description ? `<p style="margin:0 0 16px">${escapeHtml(description)}</p>` : ''}
                    <table width="100%" cellspacing="0" cellpadding="0">${rows}
                      <tr>
                        <th scope="row" style="padding:14px 12px 14px 0;text-align:left">${copy.total}</th>
                        <td style="padding:14px 0;text-align:right;font-size:20px;font-weight:bold">${total}</td>
                      </tr>
                    </table>
                    <p style="margin:0 0 20px;font-size:13px;color:#525d70">${copy.testPayment}</p>
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f2f5fb;border-radius:10px">
                      <tr><td align="center" style="padding:16px">
                        <img src="cid:order-qr@bradar" width="220" height="220" alt="${copy.qr}" style="display:block;width:100%;max-width:220px;height:auto">
                        <p style="margin:12px 0 0;font-size:14px;line-height:1.4">${qrHint}</p>
                      </td></tr>
                    </table>
                  </td></tr>
                </table>
              </td></tr>
            </table>
          </body>
          </html>`,
        attachments: [
          {
            filename: 'bradar-cinema-logo.png',
            path: join(__dirname, 'assets', 'bradar_cinema-logo.png'),
            cid: 'bradar-cinema-logo@bradar',
          },
          {
            filename: 'order-qr.png',
            content: qr,
            contentType: 'image/png',
            cid: 'order-qr@bradar',
          },
        ],
      });
      return result.accepted.length ? 'sent' : 'failed';
    } catch (error) {
      const code = error instanceof Error && 'code' in error ? error.code : undefined;
      const reason = typeof code === 'string' && /^[A-Z0-9_]+$/.test(code)
        ? code
        : error instanceof Error ? error.name : 'unknown error';
      this.logger.warn(`Receipt delivery failed for order #${order.id} (${reason})`);
      return 'failed';
    }
  }
}
