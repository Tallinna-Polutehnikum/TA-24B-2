import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { IsIn } from 'class-validator';
import { AdminGuard } from '../admin/admin.guard';
import { SubmitClubApplicationDto } from './dto/submit-club-application.dto';
import { ClubApplicationsService } from './club-applications.service';

class ReviewClubApplicationDto {
  @IsIn(['approved', 'rejected'])
  decision!: 'approved' | 'rejected';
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
    return this.applications.review(id, input.decision);
  }
}
