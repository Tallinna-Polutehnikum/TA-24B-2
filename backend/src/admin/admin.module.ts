import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { AdminController } from './admin.controller';
import { AdminGuard } from './admin.guard';
import { AdminRoleGuard } from './admin-role.guard';
import { AdminService } from './admin.service';
import { Employee } from './employee.entity';

@Module({
  imports: [MikroOrmModule.forFeature([Employee])],
  controllers: [AdminController],
  providers: [AdminService, AdminGuard, AdminRoleGuard],
  exports: [AdminService, AdminGuard, AdminRoleGuard],
})
export class AdminModule {}