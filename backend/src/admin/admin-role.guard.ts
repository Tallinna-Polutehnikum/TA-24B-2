import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { AdminGuard } from './admin.guard';

@Injectable()
export class AdminRoleGuard implements CanActivate {
  constructor(private readonly employeeGuard: AdminGuard) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    await this.employeeGuard.canActivate(context);
    const request = context.switchToHttp().getRequest<{ employee?: { role: string } }>();
    if (request.employee?.role !== 'admin' && request.employee?.role !== 'manager') {
      throw new ForbiddenException('Administrator or manager access required');
    }
    return true;
  }
}
