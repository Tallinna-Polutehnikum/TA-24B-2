import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { AdminModule } from '../admin/admin.module';
import { ClubApplication } from './club-application.entity';
import { ClubApplicationsController } from './club-applications.controller';
import { ClubApplicationsService } from './club-applications.service';

@Module({
  imports: [MikroOrmModule.forFeature([ClubApplication]), AdminModule],
  controllers: [ClubApplicationsController],
  providers: [ClubApplicationsService],
})
export class ClubApplicationsModule {}
