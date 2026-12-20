import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Logger, ValidationPipe } from '@nestjs/common';
import { MoviesService } from './movies/movies.service';
import { join } from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.enableCors({ origin: true });
  const uploadDirectory = join(process.cwd(), 'uploads');
  mkdirSync(uploadDirectory, { recursive: true });
  app.useStaticAssets(uploadDirectory, { prefix: '/uploads/' });
  const movies = app.get(MoviesService);
  const logger = new Logger('RentalSchedule');
  let running = false;
  const refresh = async () => {
    if (running) return;
    running = true;

    try {
      await movies.maintainRentals();
    } catch (error) {
      logger.error('Rental refresh failed. Retrying in one minute.', error);
    } finally {
      running = false;
    }
  };
  const requestedPort = Number(process.env.PORT ?? 3000);
  let port = requestedPort;

  try {
    await app.listen(port, '0.0.0.0');
  } catch (error) {
    const code = error instanceof Error && 'code' in error ? String(error.code) : '';
    if (requestedPort !== 3000 || !['EACCES', 'EADDRINUSE'].includes(code)) throw error;

    port = 3100;
    new Logger('Bootstrap').warn('Port 3000 is unavailable; retrying on port 3100.');
    await app.listen(port, '0.0.0.0');
  }

  const runtimeDirectory = join(process.cwd(), '..', '.bc-runtime');
  mkdirSync(runtimeDirectory, { recursive: true });
  writeFileSync(join(runtimeDirectory, 'api-port'), String(port));
  console.log(`Bradar Cinema API: http://localhost:${port}`);
  void refresh();
  setInterval(refresh, 60_000).unref();
}
bootstrap();
