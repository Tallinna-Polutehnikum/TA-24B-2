import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { LockMode, UniqueConstraintViolationException } from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/mysql';
import { PromoCode, PromoCodeScope } from './promo-code.entity';

interface PromoCodeInput {
  code?: string;
  discountPercent?: number;
  appliesTo?: PromoCodeScope;
  expiresAt?: Date | null;
  maxUses?: number | null;
  active?: boolean;
}

@Injectable()
export class PromocodesService {
  constructor(private readonly em: EntityManager) {}

  async list() {
    return this.em.fork().find(PromoCode, {}, { orderBy: { createdAt: 'DESC' } });
  }

  async create(input: unknown) {
    const data = this.validateInput(input, true);
    const em = this.em.fork();
    const promoCode = em.create(PromoCode, {
      code: data.code!,
      discountPercent: data.discountPercent!,
      appliesTo: data.appliesTo ?? 'both',
      expiresAt: data.expiresAt ?? null,
      maxUses: data.maxUses ?? null,
      usedCount: 0,
      active: data.active ?? true,
      createdAt: new Date(),
    });

    try {
      await em.persistAndFlush(promoCode);
    } catch (error) {
      if (error instanceof UniqueConstraintViolationException) {
        throw new ConflictException('A promo code with this code already exists');
      }
      throw error;
    }
    return promoCode;
  }

  async update(id: number, input: unknown) {
    const changes = this.validateInput(input);
    const em = this.em.fork();
    const promoCode = await em.findOne(PromoCode, { id });
    if (!promoCode) throw new NotFoundException('Promo code not found');

    em.assign(promoCode, changes);
    try {
      await em.flush();
    } catch (error) {
      if (error instanceof UniqueConstraintViolationException) {
        throw new ConflictException('A promo code with this code already exists');
      }
      throw error;
    }
    return promoCode;
  }

  async deactivate(id: number) {
    const em = this.em.fork();
    const promoCode = await em.findOne(PromoCode, { id });
    if (!promoCode) throw new NotFoundException('Promo code not found');
    promoCode.active = false;
    await em.flush();
    return promoCode;
  }

  async delete(id: number) {
    const em = this.em.fork();
    const promoCode = await em.findOne(PromoCode, { id });
    if (!promoCode) throw new NotFoundException('Promo code not found');
    await em.removeAndFlush(promoCode);
    return { id: promoCode.id, code: promoCode.code };
  }

  async validate(code: string, target: 'tickets' | 'vouchers') {
    const promoCode = await this.findAvailable(this.em.fork(), code, target);
    return {
      code: promoCode.code,
      discountPercent: promoCode.discountPercent,
      appliesTo: promoCode.appliesTo,
    };
  }

  async redeem(
    em: EntityManager,
    codeInput: string | undefined,
    target: 'tickets' | 'vouchers',
  ) {
    if (!codeInput?.trim()) return null;
    const promoCode = await this.findAvailable(em, codeInput, target, true);
    promoCode.usedCount += 1;
    return {
      code: promoCode.code,
      discountPercent: promoCode.discountPercent,
    };
  }

  private async findAvailable(
    em: EntityManager,
    codeInput: string,
    target: 'tickets' | 'vouchers',
    lock = false,
  ) {
    const code = codeInput.trim().toUpperCase();
    if (!/^[A-Z0-9][A-Z0-9_-]{2,39}$/.test(code)) {
      throw new BadRequestException('Enter a valid promo code');
    }

    const promoCode = await em.findOne(
      PromoCode,
      { code },
      lock ? { lockMode: LockMode.PESSIMISTIC_WRITE } : {},
    );
    if (!promoCode || !promoCode.active) {
      throw new BadRequestException('This promo code is invalid or inactive');
    }
    if (promoCode.expiresAt && promoCode.expiresAt.getTime() <= Date.now()) {
      throw new BadRequestException('This promo code has expired');
    }
    if (promoCode.maxUses !== null && promoCode.usedCount >= promoCode.maxUses) {
      throw new BadRequestException('This promo code has reached its usage limit');
    }
    if (promoCode.appliesTo !== 'both' && promoCode.appliesTo !== target) {
      throw new BadRequestException('This promo code does not apply to this purchase');
    }
    return promoCode;
  }

  private validateInput(input: unknown, isNew = false): PromoCodeInput {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      throw new BadRequestException('Promo code data must be a JSON object');
    }

    const values = input as Record<string, unknown>;
    const allowedFields = new Set(['code', 'discountPercent', 'appliesTo', 'expiresAt', 'maxUses', 'active']);
    if (Object.keys(values).length === 0) {
      throw new BadRequestException('At least one field is required');
    }

    const result: PromoCodeInput = {};
    for (const [field, value] of Object.entries(values)) {
      if (!allowedFields.has(field)) {
        throw new BadRequestException(`Field '${field}' cannot be changed`);
      }

      if (field === 'code') {
        if (typeof value !== 'string') throw new BadRequestException('Promo code must be text');
        const code = value.trim().toUpperCase();
        if (!/^[A-Z0-9][A-Z0-9_-]{2,39}$/.test(code)) {
          throw new BadRequestException('Promo code must be 3 to 40 letters, numbers, underscores, or hyphens');
        }
        result.code = code;
      } else if (field === 'discountPercent') {
        if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > 100) {
          throw new BadRequestException('Discount must be a whole percentage from 1 to 100');
        }
        result.discountPercent = value;
      } else if (field === 'appliesTo') {
        if (value !== 'both' && value !== 'tickets' && value !== 'vouchers') {
          throw new BadRequestException('Choose tickets, vouchers, or both');
        }
        result.appliesTo = value;
      } else if (field === 'expiresAt') {
        if (value === null || value === '') {
          result.expiresAt = null;
        } else if (typeof value === 'string' && Number.isFinite(Date.parse(value))) {
          result.expiresAt = new Date(value);
        } else {
          throw new BadRequestException('Enter a valid promo code expiry date');
        }
      } else if (field === 'maxUses') {
        if (value === null || value === '') {
          result.maxUses = null;
        } else if (typeof value === 'number' && Number.isInteger(value) && value > 0) {
          result.maxUses = value;
        } else {
          throw new BadRequestException('Usage limit must be a positive whole number');
        }
      } else if (field === 'active') {
        if (typeof value !== 'boolean') throw new BadRequestException('Active must be true or false');
        result.active = value;
      }
    }

    if (isNew && (!result.code || result.discountPercent === undefined)) {
      throw new BadRequestException('Promo code and discount percentage are required');
    }
    return result;
  }
}
