import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { JwtAuthGuard, LocalAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './roles.guard';

@Module({
  imports: [PassportModule],
  providers: [JwtAuthGuard, LocalAuthGuard, RolesGuard],
  exports: [JwtAuthGuard, LocalAuthGuard, RolesGuard],
})
export class SecurityModule {}