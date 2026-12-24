import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { LockMode } from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/mysql';
import { randomInt } from 'node:crypto';
import { createTransport } from 'nodemailer';
import { SubmitClubApplicationDto } from './dto/submit-club-application.dto';
import { ClubApplication } from './club-application.entity';

const confirmationCopy = {
  en: {
    subject: 'Thank you for applying to Bradar Club',
    greeting: (name: string) => `Hello, ${name}!`,
    message: 'Thank you for applying to Bradar Club. Your request will be reviewed within 2 to 15 minutes.',
    name: 'Name',
    email: 'Email',
    cardType: 'Card type',
    digitalCard: 'Digital card',
    physicalCard: 'Physical card',
  },
  ru: {
    subject: 'Спасибо за заявку в Bradar Club',
    greeting: (name: string) => `Здравствуйте, ${name}!`,
    message: 'Спасибо, что подали заявку на Bradar Club. Ваш запрос будет обработан в течение 2–15 минут.',
    name: 'Имя',
    email: 'Электронная почта',
    cardType: 'Тип карты',
    digitalCard: 'Цифровая карта',
    physicalCard: 'Физическая карта',
  },
};

const approvalCopy = {
  en: {
    subject: 'Your Bradar Club application was approved',
    greeting: (name: string) => `Hello, ${name}!`,
    message: 'Congratulations! Your Bradar Club application has been approved.',
    memberCode: 'Your member code',
  },
  ru: {
    subject: 'Ваша заявка в Bradar Club одобрена',
    greeting: (name: string) => `Здравствуйте, ${name}!`,
    message: 'Поздравляем! Ваша заявка в Bradar Club одобрена.',
    memberCode: 'Ваш код участника',
  },
};

const rejectionCopy = {
  en: {
    subject: 'Your Bradar Club application was rejected',
    introduction: 'Hello, your application to join Bradar Club was rejected for the following reason:',
    apology: 'We apologize for this unexpected decision. You may submit a new application.',
  },
  ru: {
    subject: 'Ваша заявка в Bradar Club отклонена',
    introduction: 'Здравствуйте, ваша заявка на вступление в Bradar Club была отказана по причине:',
    apology: 'Приносим извинения за неожиданный отказ! Вы также можете снова переподать заявление с новой попытки.',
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

function getErrorReason(error: unknown) {
  if (!(error instanceof Error)) return 'unknown error';
  const code = 'code' in error ? String(error.code) : error.name;
  return /^[A-Z0-9_]+$/.test(code) ? code : error.name;
}

@Injectable()
export class ClubApplicationsService {
  private readonly logger = new Logger(ClubApplicationsService.name);

  constructor(private readonly em: EntityManager) {}

  async submit(application: SubmitClubApplicationDto) {
    const em = this.em.fork();
    const record = em.create(ClubApplication, {
      fullName: application.fullName.trim(),
      email: application.email.trim().toLowerCase(),
      phone: application.phone?.trim() || null,
      birthDate: application.birthDate?.trim() || null,
      cardType: application.cardType,
      locale: application.locale,
      status: 'pending',
      createdAt: new Date(),
    });
    await em.persistAndFlush(record);

    let emailSent = false;
    try {
      await this.sendConfirmation({ ...application, fullName: record.fullName, email: record.email });
      emailSent = true;
    } catch {
      this.logger.warn(`Club application ${record.id} was saved, but its confirmation email could not be sent.`);
    }

    return { id: record.id, emailSent };
  }

  async list(status = 'all') {
    if (!['all', 'pending', 'approved', 'rejected'].includes(status)) {
      throw new BadRequestException('Invalid application status');
    }

    const applications = await this.em.fork().find(
      ClubApplication,
      status === 'all' ? {} : { status: status as ClubApplication['status'] },
      { orderBy: { createdAt: 'DESC' }, limit: 100 },
    );
    return applications.map(application => this.toView(application));
  }

  async clearRejected() {
    const deletedCount = await this.em.fork().nativeDelete(ClubApplication, { status: 'rejected' });
    return { deletedCount };
  }

  async review(id: number, decision: 'approved' | 'rejected', rejectionReason?: string) {
    const normalizedReason = decision === 'rejected' ? rejectionReason?.trim() ?? null : null;
    if (decision === 'rejected' && !normalizedReason) {
      throw new BadRequestException('A rejection reason is required.');
    }

    const em = this.em.fork();
    const reviewedApplication = await em.transactional(async tem => {
      const application = await tem.findOne(
        ClubApplication,
        { id },
        { lockMode: LockMode.PESSIMISTIC_WRITE },
      );
      if (!application) throw new NotFoundException('Club application not found');
      if (application.status !== 'pending') {
        throw new ConflictException('This application has already been reviewed');
      }

      application.status = decision;
      application.processedAt = new Date();
      application.rejectionReason = normalizedReason;

      if (decision === 'approved') {
        let memberCode: string;
        do {
          const digits = randomInt(0, 1_000_000_000_000).toString().padStart(12, '0');
          memberCode = `${digits.slice(0, 4)} ${digits.slice(4, 8)} ${digits.slice(8, 12)}`;
        } while (await tem.findOne(ClubApplication, { memberCode }));
        application.memberCode = memberCode;
      }

      await tem.flush();
      return this.toView(application);
    });

    let emailSent = false;
    try {
      if (decision === 'approved') {
        if (!reviewedApplication.memberCode) {
          throw new ServiceUnavailableException('The approved application has no member code.');
        }
        await this.sendApproval({
          ...reviewedApplication,
          memberCode: reviewedApplication.memberCode,
        });
      } else {
        const reason = reviewedApplication.rejectionReason;
        if (!reason) throw new ServiceUnavailableException('The rejected application has no rejection reason.');
        await this.sendRejection({
          ...reviewedApplication,
          rejectionReason: reason,
        });
      }
      emailSent = true;
    } catch (error) {
      if (!(error instanceof ServiceUnavailableException)) throw error;
      this.logger.warn(`Club application ${id} was ${decision}, but its notification email could not be sent.`);
    }

    return { ...reviewedApplication, emailSent };
  }

  private toView(application: ClubApplication) {
    return {
      id: application.id,
      fullName: application.fullName,
      email: application.email,
      phone: application.phone,
      birthDate: application.birthDate,
      cardType: application.cardType,
      locale: application.locale,
      status: application.status,
      memberCode: application.memberCode,
      rejectionReason: application.rejectionReason,
      createdAt: application.createdAt,
      processedAt: application.processedAt,
    };
  }

  async sendApproval(application: {
    fullName: string;
    email: string;
    locale: 'en' | 'ru';
    memberCode: string;
  }): Promise<void> {
    const { SMTP_URL, RECEIPT_FROM } = process.env;
    const missingSettings = Object.entries({ SMTP_URL, RECEIPT_FROM })
      .filter(([, value]) => !value?.trim())
      .map(([name]) => name);

    if (missingSettings.length) {
      this.logger.warn(`Club approval email unavailable. Missing settings: ${missingSettings.join(', ')}`);
      throw new ServiceUnavailableException('Club approval email is not configured.');
    }

    const copy = approvalCopy[application.locale];
    const name = application.fullName.trim();
    const greeting = copy.greeting(name);
    const transport = createTransport({
      url: SMTP_URL,
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 10000,
    });

    let accepted = false;
    try {
      const result = await transport.sendMail({
        from: { name: 'Bradar Cinema', address: RECEIPT_FROM },
        to: { name, address: application.email },
        subject: copy.subject,
        text: `${greeting}\n\n${copy.message}\n\n${copy.memberCode}: ${application.memberCode}`,
        html: `
          <!doctype html>
          <html lang="${application.locale}">
          <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
          <body style="margin:0;background:#eef2f8;color:#182238;font-family:Arial,sans-serif">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#eef2f8">
              <tr><td align="center" style="padding:20px 10px">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#fff;border:1px solid #dce4ef;border-radius:14px">
                  <tr><td style="padding:24px;background:#152346;color:#fff;border-radius:14px 14px 0 0">
                    <p style="margin:0;font-size:19px;font-weight:bold">Bradar Club</p>
                  </td></tr>
                  <tr><td style="padding:24px">
                    <p style="margin:0 0 16px;font-size:16px">${escapeHtml(greeting)}</p>
                    <p style="margin:0 0 20px;font-size:16px;line-height:1.6">${copy.message}</p>
                    <p style="margin:0 0 8px;font-size:14px;color:#525d70">${copy.memberCode}</p>
                    <p style="margin:0;font-size:24px"><strong>${escapeHtml(application.memberCode)}</strong></p>
                  </td></tr>
                </table>
              </td></tr>
            </table>
          </body>
          </html>`,
      });
      accepted = result.accepted.length > 0;
    } catch (error) {
      this.logger.error(`Club approval email delivery failed (${getErrorReason(error)}).`);
      throw new ServiceUnavailableException('Could not send the club approval email.');
    } finally {
      transport.close();
    }

    if (!accepted) {
      this.logger.warn('SMTP server did not accept the club approval email.');
      throw new ServiceUnavailableException('Could not send the club approval email.');
    }
  }

  async sendRejection(application: {
    fullName: string;
    email: string;
    locale: 'en' | 'ru';
    rejectionReason: string;
  }): Promise<void> {
    const { SMTP_URL, RECEIPT_FROM } = process.env;
    const missingSettings = Object.entries({ SMTP_URL, RECEIPT_FROM })
      .filter(([, value]) => !value?.trim())
      .map(([name]) => name);

    if (missingSettings.length) {
      this.logger.warn(`Club rejection email unavailable. Missing settings: ${missingSettings.join(', ')}`);
      throw new ServiceUnavailableException('Club rejection email is not configured.');
    }

    const copy = rejectionCopy[application.locale];
    const name = application.fullName.trim();
    const reason = application.rejectionReason.trim();
    const transport = createTransport({
      url: SMTP_URL,
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 10000,
    });

    let accepted = false;
    try {
      const result = await transport.sendMail({
        from: { name: 'Bradar Cinema', address: RECEIPT_FROM },
        to: { name, address: application.email },
        subject: copy.subject,
        text: `${copy.introduction}\n\n${reason}\n\n${copy.apology}`,
        html: `
          <!doctype html>
          <html lang="${application.locale}">
          <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
          <body style="margin:0;background:#eef2f8;color:#182238;font-family:Arial,sans-serif">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#eef2f8">
              <tr><td align="center" style="padding:20px 10px">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#fff;border:1px solid #dce4ef;border-radius:14px">
                  <tr><td style="padding:24px;background:#152346;color:#fff;border-radius:14px 14px 0 0">
                    <p style="margin:0;font-size:19px;font-weight:bold">Bradar Club</p>
                  </td></tr>
                  <tr><td style="padding:24px">
                    <p style="margin:0 0 16px;font-size:16px;line-height:1.6">${escapeHtml(copy.introduction)}</p>
                    <p style="margin:0 0 20px;font-size:16px;line-height:1.6;white-space:pre-wrap">${escapeHtml(reason)}</p>
                    <p style="margin:0;font-size:16px;line-height:1.6">${escapeHtml(copy.apology)}</p>
                  </td></tr>
                </table>
              </td></tr>
            </table>
          </body>
          </html>`,
      });
      accepted = result.accepted.length > 0;
    } catch (error) {
      this.logger.error(`Club rejection email delivery failed (${getErrorReason(error)}).`);
      throw new ServiceUnavailableException('Could not send the club rejection email.');
    } finally {
      transport.close();
    }

    if (!accepted) {
      this.logger.warn('SMTP server did not accept the club rejection email.');
      throw new ServiceUnavailableException('Could not send the club rejection email.');
    }
  }

  async sendConfirmation(application: SubmitClubApplicationDto): Promise<void> {
    const { SMTP_URL, RECEIPT_FROM } = process.env;
    const missingSettings = Object.entries({ SMTP_URL, RECEIPT_FROM })
      .filter(([, value]) => !value?.trim())
      .map(([name]) => name);

    if (missingSettings.length) {
      this.logger.warn(`Club application email unavailable. Missing settings: ${missingSettings.join(', ')}`);
      throw new ServiceUnavailableException('Club application email is not configured.');
    }

    const copy = confirmationCopy[application.locale];
    const name = application.fullName.trim();
    const greeting = copy.greeting(name);
    const details = [
      [copy.name, name],
      [copy.email, application.email],
      [copy.cardType, application.cardType === 'digital' ? copy.digitalCard : copy.physicalCard],
    ];
    const detailRows = details.map(([label, value]) => `
      <tr>
        <th scope="row" style="padding:8px 12px 8px 0;text-align:left;color:#525d70;font-size:14px;font-weight:normal;border-bottom:1px solid #e8edf5">${escapeHtml(label)}</th>
        <td style="padding:8px 0;text-align:right;font-size:14px;overflow-wrap:anywhere;border-bottom:1px solid #e8edf5">${escapeHtml(value)}</td>
      </tr>`).join('');
    const transport = createTransport({
      url: SMTP_URL,
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 10000,
    });

    let accepted = false;
    try {
      const result = await transport.sendMail({
        from: { name: 'Bradar Cinema', address: RECEIPT_FROM },
        to: { name, address: application.email },
        subject: copy.subject,
        text: `${greeting}\n\n${details.map(([label, value]) => `${label}: ${value}`).join('\n')}\n\n${copy.message}`,
        html: `
          <!doctype html>
          <html lang="${application.locale}">
          <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
          <body style="margin:0;background:#eef2f8;color:#182238;font-family:Arial,sans-serif">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#eef2f8">
              <tr><td align="center" style="padding:20px 10px">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#fff;border:1px solid #dce4ef;border-radius:14px">
                  <tr><td style="padding:24px;background:#152346;color:#fff;border-radius:14px 14px 0 0">
                    <p style="margin:0;font-size:19px;font-weight:bold">Bradar Club</p>
                  </td></tr>
                  <tr><td style="padding:24px">
                    <p style="margin:0 0 16px;font-size:16px">${escapeHtml(greeting)}</p>
                    <table width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:20px">${detailRows}</table>
                    <p style="margin:0;font-size:16px;line-height:1.6">${copy.message}</p>
                  </td></tr>
                </table>
              </td></tr>
            </table>
          </body>
          </html>`,
      });
      accepted = result.accepted.length > 0;
    } catch (error) {
      this.logger.error(`Club application email delivery failed (${getErrorReason(error)}).`);
      throw new ServiceUnavailableException('Could not send the club application confirmation email.');
    } finally {
      transport.close();
    }

    if (!accepted) {
      this.logger.warn('SMTP server did not accept the club application confirmation email.');
      throw new ServiceUnavailableException('Could not send the club application confirmation email.');
    }
  }
}
