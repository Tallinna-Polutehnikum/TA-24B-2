import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { SubmitClubApplicationDto } from './dto/submit-club-application.dto';
import { ClubApplicationsService } from './club-applications.service';

@Controller('club-applications')
export class ClubApplicationsController {
  constructor(private readonly applications: ClubApplicationsService) {}

  @Post()
  @HttpCode(HttpStatus.NO_CONTENT)
  submit(@Body() input: SubmitClubApplicationDto): Promise<void> {
    return this.applications.sendConfirmation(input);
  }
}
