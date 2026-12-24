import { Body, Controller, Delete, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { IsEmail, IsString, MinLength } from 'class-validator';
import { AdminGuard } from './admin.guard';
import { AdminService } from './admin.service';

class LoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  password!: string;
}

class AdminRegistrationDto extends LoginDto {
  @IsString()
  @MinLength(2)
  name!: string;

  @IsString()
  @MinLength(32)
  setupKey!: string;
}

class TicketLookupDto {
  @IsString()
  code!: string;
}

interface AuthenticatedRequest {
  employee: { id: number; email: string; role: 'admin' | 'staff' };
}

@Controller('admin')
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('auth/setup')
  registrationStatus() {
    return this.admin.adminRegistrationStatus();
  }

  @Post('auth/register')
  register(@Body() input: AdminRegistrationDto) {
    return this.admin.register(input);
  }

  @Post('auth/login')
  login(@Body() input: LoginDto) {
    return this.admin.login(input);
  }

  @Get('auth/me')
  @UseGuards(AdminGuard)
  me(@Req() request: AuthenticatedRequest) {
    return this.admin.me(request.employee.id);
  }

  @Post('tickets/lookup')
  @UseGuards(AdminGuard)
  lookupTicket(@Body() input: TicketLookupDto) {
    return this.admin.lookupTicket(input.code);
  }

  @Get('tickets')
  @UseGuards(AdminGuard)
  listTickets(@Query('search') search = '') {
    return this.admin.listTickets(search);
  }

  @Post('tickets/validate')
  @UseGuards(AdminGuard)
  validateTicket(@Body() input: TicketLookupDto) {
    return this.admin.validateTicket(input.code);
  }

  @Delete('tickets/:code')
  @UseGuards(AdminGuard)
  deleteTicket(@Param('code') code: string) {
    return this.admin.deleteTicket(code);
  }
}