import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { createObserveModule } from '@nestjs/observe';
import { FiltroExcepcionHttp } from './common/filters/http-exception.filter.js';
import { EntornoModule } from './config/env.config.js';
import { DatabaseModule } from './database/database.module.js';
import { OrigenGuard } from './security/guards/origen.guard.js';
import { AuditoriaModule } from './modules/auditoria.module.js';
import { AuthModule } from './modules/auth.module.js';
import { AdministracionModule } from './modules/administracion.module.js';
import { CatalogoModule } from './modules/catalogo.module.js';
import { FarmaciaModule } from './modules/farmacia.module.js';
import { SaludModule } from './modules/salud.module.js';
import { UbicacionModule } from './modules/ubicacion.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    EntornoModule,
    // Distributed tracing, auto-correlated logs, request/job metrics, error
    // telemetry, alarms, and more — out of the box. Sign up at https://observe.nestjs.com,
    // then run `npx @nestjs/observe link` to write your key pair into .env.
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'backend',
    }),
    DatabaseModule,
    AuthModule,
    AdministracionModule,
    CatalogoModule,
    AuditoriaModule,
    FarmaciaModule,
    UbicacionModule,
    SaludModule,
  ],
  providers: [
    { provide: APP_FILTER, useClass: FiltroExcepcionHttp },
    { provide: APP_GUARD, useClass: OrigenGuard },
  ],
})
export class AppModule {}
