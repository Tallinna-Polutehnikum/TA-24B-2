import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Logger, ValidationPipe } from '@nestjs/common';
import { MoviesService } from './movies/movies.service';
import { join } from 'node:path';
import { mkdirSync } from 'node:fs';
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
  await app.listen(Number(process.env.PORT ?? 3000), '0.0.0.0');
  console.log(`Bradar Cinema API: http://localhost:${process.env.PORT ?? 3000}`);
  void refresh();
  setInterval(refresh, 60_000).unref();
}
bootstrap();
