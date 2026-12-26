import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { AdminService } from './admin.service';

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly admin: AdminService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{ headers: Record<string, string | undefined>; employee?: unknown }>();
    const header = request.headers.authorization;
    if (!header?.startsWith('Bearer ')) throw new UnauthorizedException('Login required');

    const employee = this.admin.verifyToken(header.slice(7));
    if (!employee) throw new UnauthorizedException('Login session expired');
    if (employee.role !== 'manager' && employee.role !== 'admin' && employee.role !== 'staff') {
      throw new ForbiddenException('Employee access required');
    }

    const currentEmployee = await this.admin.me(employee.id);
    if (currentEmployee.role !== employee.role) throw new ForbiddenException('Employee access has changed');

    request.employee = currentEmployee;
    return true;
  }
}
