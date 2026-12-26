import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { IsIn, IsString, Length, Matches } from 'class-validator';
import { AdminGuard } from '../admin/admin.guard';
import { AdminRoleGuard } from '../admin/admin-role.guard';
import { PromocodesService } from './promocodes.service';

class PromoCodeValidationDto {
  @IsString()
  @Length(3, 40)
  @Matches(/^[A-Za-z0-9][A-Za-z0-9_-]{2,39}$/)
  code!: string;

  @IsIn(['tickets', 'vouchers'])
  appliesTo!: 'tickets' | 'vouchers';
}

@Controller('admin/promocodes')
export class PromocodesController {
  constructor(private readonly promocodes: PromocodesService) {}

  @Get()
  @UseGuards(AdminGuard)
  list() {
    return this.promocodes.list();
  }

  @Post()
  @UseGuards(AdminRoleGuard)
  create(@Body() input: unknown) {
    return this.promocodes.create(input);
  }

  @Patch(':id')
  @UseGuards(AdminRoleGuard)
  update(@Param('id', ParseIntPipe) id: number, @Body() input: unknown) {
    return this.promocodes.update(id, input);
  }

  @Delete(':id')
  @UseGuards(AdminRoleGuard)
  deactivate(@Param('id', ParseIntPipe) id: number) {
    return this.promocodes.deactivate(id);
  }
}

@Controller('promocodes')
export class PromoCodeValidationController {
  constructor(private readonly promocodes: PromocodesService) {}

  @Post('validate')
  validate(@Body() input: PromoCodeValidationDto) {
    return this.promocodes.validate(input.code, input.appliesTo);
  }
}
