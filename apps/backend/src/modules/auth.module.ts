import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ENTORNO, EntornoModule, type Entorno } from '../config/env.config.js';
import { AuthController } from '../controllers/auth.controller.js';
import { SesionRepository } from '../repositories/sesion.repository.js';
import { UsuarioRepository } from '../repositories/usuario.repository.js';
import { JwtAuthGuard } from '../security/guards/jwt-auth.guard.js';
import { RolesGuard } from '../security/guards/roles.guard.js';
import { AuthService } from '../services/auth.service.js';
import { TokenService } from '../services/token.service.js';
import { LimiteModule } from './limite.module.js';

@Module({
  imports: [
    EntornoModule,
    LimiteModule,
    JwtModule.registerAsync({
      imports: [EntornoModule],
      inject: [ENTORNO],
      useFactory: (entorno: Entorno) => ({
        secret: entorno.jwtSecret,
        signOptions: { expiresIn: '15m' },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, TokenService, UsuarioRepository, SesionRepository, JwtAuthGuard, RolesGuard],
  exports: [AuthService, JwtAuthGuard, RolesGuard, JwtModule],
})
export class AuthModule {}
