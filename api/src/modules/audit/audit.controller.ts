import { AuditService } from './audit.service';
import { AuditAction } from '@prisma/client';
import { Controller, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Role } from '@prisma/client';
import { Roles } from '@/common/decorators/roles.decorator';
import { Get, Query } from '@nestjs/common';

@Controller('audit-logs')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  findAll(
    @Query('page') page?: string,
    @Query('entity') entity?: string,
    @Query('userId') userId?: string,
    @Query('action') action?: AuditAction,
  ) {
    return this.auditService.findAll({
      page: page ? parseInt(page, 10) : 1,
      entity,
      userId,
      action,
    });
  }
}
