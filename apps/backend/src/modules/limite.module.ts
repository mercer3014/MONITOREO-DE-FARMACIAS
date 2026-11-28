import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';

@Module({
  imports: [
    ThrottlerModule.forRoot({
      throttlers: [{ name: 'default', ttl: 60_000, limit: 100 }],
      errorMessage: 'Demasiadas solicitudes. Espera un momento.',
    }),
  ],
  exports: [ThrottlerModule],
})
export class LimiteModule {}
