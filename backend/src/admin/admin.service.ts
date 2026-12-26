import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { LockMode, UniqueConstraintViolationException } from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/mysql';
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Employee } from './employee.entity';
import { TicketOrder } from '../orders/ticket-order.entity';

interface AuthInput {
  email: string;
  password: string;
}

interface AdminRegistrationInput extends AuthInput {
  name: string;
  setupKey: string;
}

interface EmployeeRegistrationInput {
  name: string;
  password: string;
  inviteToken: string;
}

const MANAGER_EMAIL = 'samircibis2008@gmail.com';

function hasErrorCode(error: unknown, code: string) {
  return error instanceof Error && 'code' in error && error.code === code;
}

@Injectable()
export class AdminService implements OnModuleInit {
  private initialAdminSetupKey: string | null = null;
  private registrationInProgress = false;
  private authSecret: string | null = null;

  constructor(private readonly em: EntityManager) {}

  private secret() {
    if (this.authSecret) return this.authSecret;

    const configuredSecret = process.env.ADMIN_AUTH_SECRET?.trim();
    if (configuredSecret) {
      if (Buffer.byteLength(configuredSecret, 'utf8') < 32) {
        throw new InternalServerErrorException('ADMIN_AUTH_SECRET must contain at least 32 characters');
      }
      this.authSecret = configuredSecret;
      return this.authSecret;
    }

    const runtimeDirectory = resolve(__dirname, '..', '..', '..', '.bc-runtime');
    const secretPath = join(runtimeDirectory, 'admin-auth-secret');
    mkdirSync(runtimeDirectory, { recursive: true });

    try {
      const savedSecret = readFileSync(secretPath, 'utf8').trim();
      if (Buffer.byteLength(savedSecret, 'utf8') < 32) {
        throw new InternalServerErrorException('Stored admin authentication secret is invalid');
      }
      this.authSecret = savedSecret;
      return this.authSecret;
    } catch (error) {
      if (!hasErrorCode(error, 'ENOENT')) throw error;
    }

    const generatedSecret = randomBytes(32).toString('base64url');
    try {
      writeFileSync(secretPath, generatedSecret, { encoding: 'utf8', flag: 'wx', mode: 0o600 });
      this.authSecret = generatedSecret;
    } catch (error) {
      if (!hasErrorCode(error, 'EEXIST')) throw error;
      const savedSecret = readFileSync(secretPath, 'utf8').trim();
      if (Buffer.byteLength(savedSecret, 'utf8') < 32) {
        throw new InternalServerErrorException('Stored admin authentication secret is invalid');
      }
      this.authSecret = savedSecret;
    }
    return this.authSecret;
  }

  async onModuleInit() {
    this.secret();
    const em = this.em.fork();
    const managerAccount = await em.findOne(Employee, { email: MANAGER_EMAIL });
    if (managerAccount && (managerAccount.role === 'admin' || managerAccount.role === 'staff')) {
      managerAccount.role = 'manager';
      await em.flush();
    }
    const privilegedEmployee = await em.findOne(Employee, { role: { $in: ['admin', 'manager'] } });
    if (privilegedEmployee) return;

    const setupKey = process.env.ADMIN_SETUP_KEY?.trim();
    if (setupKey && Buffer.byteLength(setupKey, 'utf8') < 32) {
      throw new InternalServerErrorException('ADMIN_SETUP_KEY must contain at least 32 characters');
    }
    if (setupKey) {
      this.initialAdminSetupKey = setupKey;
      new Logger('AdminSetup').warn('No Manager account exists. Complete first-time setup using ADMIN_SETUP_KEY.');
    } else {
      this.initialAdminSetupKey = randomBytes(32).toString('base64url');
      new Logger('AdminSetup').warn(`No Manager account exists. One-time setup code: ${this.initialAdminSetupKey}`);
    }
  }

  async adminRegistrationStatus() {
    if (!this.initialAdminSetupKey || this.registrationInProgress) return { available: false };
    const privilegedEmployee = await this.em.fork().findOne(Employee, { role: { $in: ['admin', 'manager'] } });
    return { available: !privilegedEmployee };
  }

  private hashPassword(password: string) {
    const salt = randomBytes(16).toString('hex');
    const hash = scryptSync(password, salt, 64).toString('hex');
    return `scrypt:${salt}:${hash}`;
  }

  private verifyPassword(password: string, stored: string) {
    const [kind, salt, hash] = stored.split(':');
    if (kind !== 'scrypt' || !salt || !hash) return false;
    const actual = scryptSync(password, salt, 64);
    const expected = Buffer.from(hash, 'hex');
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  }

  createToken(employee: Employee) {
    const payload = Buffer.from(JSON.stringify({
      id: employee.id,
      email: employee.email,
      role: employee.role,
      expiresAt: Date.now() + 8 * 60 * 60 * 1000,
    })).toString('base64url');
    return this.signPayload(payload);
  }

  private signPayload(payload: string) {
    const signature = createHmac('sha256', this.secret()).update(payload).digest('base64url');
    return `${payload}.${signature}`;
  }

  private verifySignedPayload(token: string) {
    const [payload, signature, extra] = token.split('.');
    if (!payload || !signature || extra) return null;
    const expected = createHmac('sha256', this.secret()).update(payload).digest('base64url');
    const signatureBuffer = Buffer.from(signature);
    const expectedBuffer = Buffer.from(expected);
    if (signatureBuffer.length !== expectedBuffer.length || !timingSafeEqual(signatureBuffer, expectedBuffer)) return null;

    try {
      return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Record<string, unknown>;
    } catch {
      return null;
    }
  }

  verifyToken(token: string): { id: number; email: string; role: 'manager' | 'admin' | 'staff' } | null {
    const data = this.verifySignedPayload(token);
    if (
      !data ||
      !Number.isSafeInteger(data.id) ||
      typeof data.email !== 'string' ||
      (data.role !== 'manager' && data.role !== 'admin' && data.role !== 'staff') ||
      typeof data.expiresAt !== 'number' ||
      data.expiresAt < Date.now()
    ) return null;
    return { id: data.id as number, email: data.email, role: data.role };
  }

  private publicEmployee(employee: Employee) {
    return { id: employee.id, name: employee.name, email: employee.email, role: employee.role };
  }

  async register(input: AdminRegistrationInput) {
    const setupKey = this.initialAdminSetupKey;
    if (!setupKey || this.registrationInProgress) {
      throw new ForbiddenException('Manager setup is closed');
    }

    const suppliedKey = Buffer.from(input.setupKey.trim());
    const expectedKey = Buffer.from(setupKey);
    if (suppliedKey.length !== expectedKey.length || !timingSafeEqual(suppliedKey, expectedKey)) {
      throw new UnauthorizedException('Invalid administrator setup code');
    }

    this.registrationInProgress = true;
    try {
      const em = this.em.fork();
      if (await em.findOne(Employee, { role: { $in: ['admin', 'manager'] } })) {
        this.initialAdminSetupKey = null;
        throw new ForbiddenException('Manager setup is closed');
      }

      const name = input.name.trim();
      const email = input.email.trim().toLowerCase();
      if (name.length < 2) throw new BadRequestException('Name must contain at least 2 characters');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new BadRequestException('Enter a valid email address');
      if (email !== MANAGER_EMAIL) {
        throw new BadRequestException(`The initial Manager account must use ${MANAGER_EMAIL}`);
      }
      if (input.password.length < 8) throw new BadRequestException('Password must contain at least 8 characters');

      let employee = await em.findOne(Employee, { email });
      if (employee) {
        if (employee.role === 'manager' || !this.verifyPassword(input.password, employee.passwordHash)) {
          throw new UnauthorizedException('Incorrect email or password');
        }
        employee.role = 'manager';
        await em.flush();
      } else {
        employee = em.create(Employee, {
          name,
          email,
          passwordHash: this.hashPassword(input.password),
          role: 'manager',
          createdAt: new Date(),
        });
        await em.persistAndFlush(employee);
      }

      this.initialAdminSetupKey = null;
      return { token: this.createToken(employee), employee: this.publicEmployee(employee) };
    } finally {
      this.registrationInProgress = false;
    }
  }

  async createEmployeeInvitation(emailInput: string) {
    const email = emailInput.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new BadRequestException('Enter a valid email address');

    const employee = await this.em.fork().findOne(Employee, { email });
    if (employee && employee.role !== 'disabled') {
      throw new ConflictException('An active employee account already uses this email');
    }

    const expiresAt = Date.now() + 24 * 60 * 60 * 1000;
    const payload = Buffer.from(JSON.stringify({
      email,
      purpose: 'employee-invitation',
      expiresAt,
      nonce: randomBytes(16).toString('base64url'),
    })).toString('base64url');
    return { email, expiresAt, role: email === MANAGER_EMAIL ? 'manager' : 'staff', token: this.signPayload(payload) };
  }

  getEmployeeInvitation(token: string) {
    const invitation = this.verifySignedPayload(token);
    if (
      !invitation ||
      invitation.purpose !== 'employee-invitation' ||
      typeof invitation.email !== 'string' ||
      typeof invitation.expiresAt !== 'number' ||
      invitation.expiresAt < Date.now() ||
      typeof invitation.nonce !== 'string'
    ) {
      throw new UnauthorizedException('This employee invitation is invalid or expired');
    }
    return {
      email: invitation.email,
      expiresAt: invitation.expiresAt,
      role: invitation.email === MANAGER_EMAIL ? 'manager' : 'staff',
    };
  }

  async registerEmployee(input: EmployeeRegistrationInput) {
    const { email } = this.getEmployeeInvitation(input.inviteToken);
    const name = input.name.trim();
    if (name.length < 2) throw new BadRequestException('Name must contain at least 2 characters');
    if (input.password.length < 8) throw new BadRequestException('Password must contain at least 8 characters');

    const em = this.em.fork();
    const employee = await em.findOne(Employee, { email });
    if (employee && employee.role !== 'disabled') {
      throw new ConflictException('This employee invitation has already been used');
    }

    const role = email === MANAGER_EMAIL ? 'manager' : 'staff';
    if (employee) {
      employee.name = name;
      employee.passwordHash = this.hashPassword(input.password);
      employee.role = role;
      employee.createdAt = new Date();
      await em.flush();
    } else {
      const newEmployee = em.create(Employee, {
        name,
        email,
        passwordHash: this.hashPassword(input.password),
        role,
        createdAt: new Date(),
      });
      try {
        await em.persistAndFlush(newEmployee);
        return { token: this.createToken(newEmployee), employee: this.publicEmployee(newEmployee) };
      } catch (error) {
        if (error instanceof UniqueConstraintViolationException) {
          throw new ConflictException('This employee invitation has already been used');
        }
        throw error;
      }
    }

    return { token: this.createToken(employee), employee: this.publicEmployee(employee) };
  }

  async listEmployees() {
    const employees = await this.em.fork().find(Employee, {}, { orderBy: { createdAt: 'ASC' } });
    return employees.map(employee => this.publicEmployee(employee));
  }

  async disableEmployee(
    id: number,
    actor: { id: number; role: 'manager' | 'admin' | 'staff' | 'disabled' },
  ) {
    if (actor.role !== 'manager' && actor.role !== 'admin') {
      throw new ForbiddenException('Administrator or manager access required');
    }
    const em = this.em.fork();
    return em.transactional(async tem => {
      const employee = await tem.findOne(Employee, { id }, { lockMode: LockMode.PESSIMISTIC_WRITE });
      if (!employee) throw new NotFoundException('Employee not found');
      if (employee.role === 'manager' || employee.email.trim().toLowerCase() === MANAGER_EMAIL) {
        throw new ForbiddenException('Manager access cannot be removed');
      }
      if (employee.role === 'admin' && actor.role !== 'manager') {
        throw new ForbiddenException('Only a manager can remove administrator access');
      }
      if (employee.role !== 'staff' && employee.role !== 'admin') {
        throw new BadRequestException('This account cannot be disabled');
      }

      employee.role = 'disabled';
      employee.passwordHash = this.hashPassword(randomBytes(32).toString('base64url'));
      await tem.flush();
      return this.publicEmployee(employee);
    });
  }

  async updateEmployeeRole(
    id: number,
    role: 'admin' | 'staff',
    actor: { id: number; role: 'manager' | 'admin' | 'staff' | 'disabled' },
  ) {
    if (actor.role !== 'manager' && actor.role !== 'admin') {
      throw new ForbiddenException('Administrator or manager access required');
    }
    const em = this.em.fork();
    return em.transactional(async tem => {
      const employee = await tem.findOne(Employee, { id }, { lockMode: LockMode.PESSIMISTIC_WRITE });
      if (!employee) throw new NotFoundException('Employee not found');
      if (employee.role === 'disabled') {
        throw new BadRequestException('Disabled accounts cannot be assigned a role');
      }
      if (employee.role === 'manager' || employee.email.trim().toLowerCase() === MANAGER_EMAIL) {
        throw new ForbiddenException('Manager access cannot be changed');
      }
      if (employee.role === 'admin' && actor.role !== 'manager') {
        throw new ForbiddenException('Only a manager can change administrator access');
      }

      employee.role = role;
      await tem.flush();
      return this.publicEmployee(employee);
    });
  }

  async login(input: AuthInput) {
    const email = input.email.trim().toLowerCase();
    const employee = await this.em.fork().findOne(Employee, { email });
    if (
      !employee ||
      !this.verifyPassword(input.password, employee.passwordHash) ||
      (employee.role !== 'manager' && employee.role !== 'admin' && employee.role !== 'staff')
    ) {
      throw new UnauthorizedException('Incorrect email or password');
    }
    return { token: this.createToken(employee), employee: this.publicEmployee(employee) };
  }

  async me(id: number) {
    const employee = await this.em.fork().findOne(Employee, { id });
    if (!employee) throw new UnauthorizedException('Employee session is invalid');
    return this.publicEmployee(employee);
  }

  async listTickets(search = '') {
    const term = search.trim();
    const orders = await this.em.fork().find(
      TicketOrder,
      {
        kind: 'ticket',
        ...(term ? {
          $or: [
            { code: { $like: `%${term}%` } },
            { title: { $like: `%${term}%` } },
          ],
        } : {}),
      },
      { orderBy: { createdAt: 'DESC' }, limit: 100 },
    );

    return orders.map(order => {
      const { status, reason } = this.getTicketStatus(order);
      return {
        code: order.code,
        title: order.title,
        details: order.details,
        total: order.total,
        email: order.customerEmail,
        createdAt: order.createdAt,
        checkedInAt: order.checkedInAt,
        status,
        reason,
      };
    });
  }

  async listVouchers(search = '') {
    const term = search.trim();
    const orders = await this.em.fork().find(
      TicketOrder,
      {
        kind: 'voucher',
        ...(term ? {
          $or: [
            { code: { $like: `%${term}%` } },
            { title: { $like: `%${term}%` } },
          ],
        } : {}),
      },
      { orderBy: { createdAt: 'DESC' }, limit: 100 },
    );

    return orders.map(order => {
      const { status, reason } = this.getTicketStatus(order);
      return {
        code: order.code,
        title: order.title,
        details: order.details,
        total: order.total,
        email: order.customerEmail,
        createdAt: order.createdAt,
        checkedInAt: order.checkedInAt,
        status,
        reason,
      };
    });
  }

  async lookupTicket(code: string) {
    const normalizedCode = code.trim().toLowerCase();
    if (!normalizedCode) throw new BadRequestException('Enter a ticket code');

    const order = await this.em.fork().findOne(TicketOrder, { code: normalizedCode });
    if (!order) return { found: false, status: 'not-found', ticket: null };

    const { status, reason } = this.getTicketStatus(order);

    return {
      found: true,
      status,
      reason,
      ticket: {
        code: order.code,
        kind: order.kind,
        title: order.title,
        details: order.details,
        total: order.total,
        email: order.customerEmail,
        cardLastDigits: order.cardLastDigits,
        createdAt: order.createdAt,
        checkedInAt: order.checkedInAt,
      },
    };
  }

  async lookupVoucher(code: string) {
    const normalizedCode = code.trim().toLowerCase();
    if (!normalizedCode) throw new BadRequestException('Enter a voucher code');

    const order = await this.em.fork().findOne(TicketOrder, { code: normalizedCode, kind: 'voucher' });
    if (!order) return { found: false, status: 'not-found', voucher: null };

    const { status, reason } = this.getTicketStatus(order);
    return {
      found: true,
      status,
      reason,
      voucher: {
        code: order.code,
        kind: order.kind,
        title: order.title,
        details: order.details,
        total: order.total,
        email: order.customerEmail,
        cardLastDigits: order.cardLastDigits,
        createdAt: order.createdAt,
        checkedInAt: order.checkedInAt,
      },
    };
  }

  async validateTicket(code: string) {
    const normalizedCode = code.trim().toLowerCase();
    if (!normalizedCode) throw new BadRequestException('Enter a ticket code');

    const em = this.em.fork();
    return em.transactional(async tem => {
      const order = await tem.findOne(
        TicketOrder,
        { code: normalizedCode },
        { lockMode: LockMode.PESSIMISTIC_WRITE },
      );
      if (!order) throw new NotFoundException('Ticket not found');
      if (order.kind !== 'ticket') throw new BadRequestException('Only movie tickets can be validated');
      if (order.checkedInAt) throw new ConflictException('Ticket is already used');

      order.checkedInAt = new Date();
      await tem.flush();

      return {
        code: order.code,
        checkedInAt: order.checkedInAt,
      };
    });
  }

  async validateVoucher(code: string) {
    const normalizedCode = code.trim().toLowerCase();
    if (!normalizedCode) throw new BadRequestException('Enter a voucher code');

    const em = this.em.fork();
    return em.transactional(async tem => {
      const order = await tem.findOne(
        TicketOrder,
        { code: normalizedCode, kind: 'voucher' },
        { lockMode: LockMode.PESSIMISTIC_WRITE },
      );
      if (!order) throw new NotFoundException('Voucher not found');
      if (order.checkedInAt) throw new ConflictException('Voucher is already used');

      order.checkedInAt = new Date();
      await tem.flush();

      return {
        code: order.code,
        checkedInAt: order.checkedInAt,
      };
    });
  }

  async deleteTicket(code: string) {
    const normalizedCode = code.trim().toLowerCase();
    if (!normalizedCode) throw new BadRequestException('Enter a ticket code');

    const em = this.em.fork();
    const order = await em.findOne(TicketOrder, { code: normalizedCode, kind: 'ticket' });
    if (!order) throw new NotFoundException('Ticket not found');

    em.remove(order);
    await em.flush();
    return { deleted: true, code: order.code };
  }

  async deleteVoucher(code: string) {
    const normalizedCode = code.trim().toLowerCase();
    if (!normalizedCode) throw new BadRequestException('Enter a voucher code');

    const em = this.em.fork();
    const order = await em.findOne(TicketOrder, { code: normalizedCode, kind: 'voucher' });
    if (!order) throw new NotFoundException('Voucher not found');

    em.remove(order);
    await em.flush();
    return { deleted: true, code: order.code };
  }

  async clearObsoleteTickets() {
    const em = this.em.fork();
    return em.transactional(async tem => {
      const tickets = await tem.find(
        TicketOrder,
        { kind: 'ticket' },
        { lockMode: LockMode.PESSIMISTIC_WRITE },
      );
      const used = tickets.filter(ticket => Boolean(ticket.checkedInAt));
      const expired = tickets.filter(ticket =>
        !ticket.checkedInAt && this.getTicketStatus(ticket).reason === 'expired',
      );
      const obsolete = [...used, ...expired];

      for (const ticket of obsolete) tem.remove(ticket);
      await tem.flush();

      return {
        deletedCount: obsolete.length,
        expiredCount: expired.length,
        usedCount: used.length,
      };
    });
  }

  private getTicketStatus(order: TicketOrder) {
    let status = 'valid';
    let reason = '';
    if (order.checkedInAt) {
      status = 'invalid';
      reason = 'already-used';
    } else if (order.kind === 'ticket') {
      const startsAt = order.details.startsAt;
      if (typeof startsAt !== 'string' || !Number.isFinite(Date.parse(startsAt))) {
        status = 'invalid';
        reason = 'invalid-screening-time';
      } else if (Date.parse(startsAt) <= Date.now()) {
        status = 'invalid';
        reason = 'expired';
      }
    }
    return { status, reason };
  }
}