import { NestFactory } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { AppModule, ObserveInstrument } from './app.module.js';
import { tuberiaValidacion } from './common/pipes/validacion.pipe.js';
import { cargarEntorno } from './config/env.config.js';

async function bootstrap() {
  const entorno = cargarEntorno();
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });
  app.getHttpAdapter().getInstance().set('trust proxy', 1);
  app.use(helmet());
  app.use(cookieParser());
  app.enableCors({ origin: entorno.corsOrigins, credentials: true });
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(tuberiaValidacion);
  await app.listen(entorno.puerto);
}

await bootstrap();
