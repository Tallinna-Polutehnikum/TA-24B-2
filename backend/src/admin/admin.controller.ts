import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { IsEmail, IsIn, IsString, MinLength } from 'class-validator';
import { AdminGuard } from './admin.guard';
import { AdminRoleGuard } from './admin-role.guard';
import { AdminService } from './admin.service';

class LoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  password!: string;
}

class AdminSetupDto extends LoginDto {
  @IsString()
  @MinLength(2)
  name!: string;

  @IsString()
  @MinLength(32)
  setupKey!: string;
}

class EmployeeRegistrationDto {
  @IsString()
  @MinLength(2)
  name!: string;

  @IsString()
  @MinLength(8)
  password!: string;

  @IsString()
  @MinLength(32)
  inviteToken!: string;
}

class EmployeeInvitationDto {
  @IsEmail()
  email!: string;
}

class EmployeeRoleDto {
  @IsIn(['admin', 'staff'])
  role!: 'admin' | 'staff';
}

class EmployeeInvitationCheckDto {
  @IsString()
  @MinLength(32)
  token!: string;
}

class OrderCodeDto {
  @IsString()
  code!: string;
}

interface AuthenticatedRequest {
  employee: { id: number; name: string; email: string; role: 'manager' | 'admin' | 'staff' | 'disabled' };
}

@Controller('admin')
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('auth/setup')
  registrationStatus() {
    return this.admin.adminRegistrationStatus();
  }

  @Post('auth/setup')
  setupAdmin(@Body() input: AdminSetupDto) {
    return this.admin.register(input);
  }

  @Post('auth/invitation')
  checkEmployeeInvitation(@Body() input: EmployeeInvitationCheckDto) {
    return this.admin.getEmployeeInvitation(input.token);
  }

  @Post('auth/register')
  registerEmployee(@Body() input: EmployeeRegistrationDto) {
    return this.admin.registerEmployee(input);
  }

  @Post('auth/login')
  login(@Body() input: LoginDto) {
    return this.admin.login(input);
  }

  @Get('auth/me')
  @UseGuards(AdminGuard)
  me(@Req() request: AuthenticatedRequest) {
    return request.employee;
  }

  @Get('employees')
  @UseGuards(AdminRoleGuard)
  listEmployees() {
    return this.admin.listEmployees();
  }

  @Post('employees/invitations')
  @UseGuards(AdminRoleGuard)
  createEmployeeInvitation(@Body() input: EmployeeInvitationDto) {
    return this.admin.createEmployeeInvitation(input.email);
  }

  @Patch('employees/:id/disable')
  @UseGuards(AdminRoleGuard)
  disableEmployee(@Param('id', ParseIntPipe) id: number, @Req() request: AuthenticatedRequest) {
    return this.admin.disableEmployee(id, request.employee);
  }

  @Patch('employees/:id/role')
  @UseGuards(AdminRoleGuard)
  updateEmployeeRole(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: EmployeeRoleDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.admin.updateEmployeeRole(id, input.role, request.employee);
  }

  @Post('tickets/lookup')
  @UseGuards(AdminGuard)
  lookupTicket(@Body() input: OrderCodeDto) {
    return this.admin.lookupTicket(input.code);
  }

  @Get('tickets')
  @UseGuards(AdminGuard)
  listTickets(@Query('search') search = '') {
    return this.admin.listTickets(search);
  }

  @Post('vouchers/lookup')
  @UseGuards(AdminGuard)
  lookupVoucher(@Body() input: OrderCodeDto) {
    return this.admin.lookupVoucher(input.code);
  }

  @Get('vouchers')
  @UseGuards(AdminGuard)
  listVouchers(@Query('search') search = '') {
    return this.admin.listVouchers(search);
  }

  @Post('vouchers/validate')
  @UseGuards(AdminGuard)
  validateVoucher(@Body() input: OrderCodeDto) {
    return this.admin.validateVoucher(input.code);
  }

  @Delete('vouchers/:code')
  @UseGuards(AdminRoleGuard)
  deleteVoucher(@Param('code') code: string) {
    return this.admin.deleteVoucher(code);
  }

  @Post('tickets/validate')
  @UseGuards(AdminGuard)
  validateTicket(@Body() input: OrderCodeDto) {
    return this.admin.validateTicket(input.code);
  }

  @Delete('tickets/:code')
  @UseGuards(AdminRoleGuard)
  deleteTicket(@Param('code') code: string) {
    return this.admin.deleteTicket(code);
  }

  @Delete('tickets')
  @UseGuards(AdminRoleGuard)
  clearObsoleteTickets() {
    return this.admin.clearObsoleteTickets();
  }
}