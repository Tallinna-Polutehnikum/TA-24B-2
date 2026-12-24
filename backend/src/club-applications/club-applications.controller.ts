import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { IsIn, IsString, MaxLength, MinLength, ValidateIf } from 'class-validator';
import { AdminGuard } from '../admin/admin.guard';
import { AdminRoleGuard } from '../admin/admin-role.guard';
import { SubmitClubApplicationDto } from './dto/submit-club-application.dto';
import { ClubApplicationsService } from './club-applications.service';

class ReviewClubApplicationDto {
  @IsIn(['approved', 'rejected'])
  decision!: 'approved' | 'rejected';

  @ValidateIf(input => input.decision === 'rejected')
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  reason?: string;
}

@Controller('club-applications')
export class ClubApplicationsController {
  constructor(private readonly applications: ClubApplicationsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  submit(@Body() input: SubmitClubApplicationDto) {
    return this.applications.submit(input);
  }

  @Get('admin')
  @UseGuards(AdminGuard)
  list(@Query('status') status = 'all') {
    return this.applications.list(status);
  }

  @Patch('admin/:id')
  @UseGuards(AdminGuard)
  review(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: ReviewClubApplicationDto,
  ) {
    return this.applications.review(id, input.decision, input.reason);
  }

  @Delete('admin/rejected')
  @UseGuards(AdminRoleGuard)
  clearRejected() {
    return this.applications.clearRejected();
  }
}
