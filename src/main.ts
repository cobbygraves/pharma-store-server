import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';
import cookieParser from 'cookie-parser';
import * as express from 'express';
import { AllExceptionsFilter } from './filters/http-exception.filter';
import { logger } from './lib/util';

async function bootstrap() {
  // Nest's own body parser is off so the parsers below can keep the 10mb limit
  // *and* stash the untouched bytes, which the Paystack webhook needs to check
  // the request signature — the re-serialized JSON does not hash the same.
  const app = await NestFactory.create(AppModule, { bodyParser: false });
  const configService = app.get(ConfigService);

  app.useGlobalFilters(app.get(AllExceptionsFilter));

  // This used to be `app.useGlobalPipes()` with no argument, which registered
  // nothing: every class-validator decorator in the project was inert and
  // request bodies reached the services exactly as sent.
  app.useGlobalPipes(
    new ValidationPipe({
      // Drop properties no DTO declares, so a client cannot smuggle extra
      // fields into a service (`amountPaid` on a subscription, say).
      whitelist: true,
      transform: true,
      // The clients post numbers as strings ('12' for a quantity), so the
      // declared property type does the coercion rather than each DTO.
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // CORS configuration

  app.enableCors({
    origin: true,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'X-CSRF-TOKEN', 'Authorization'],
  });

  // Cookie parser middleware
  app.use(cookieParser());

  // JSON and URL-encoded payload limits
  app.use(
    express.json({
      limit: '10mb',
      verify: (req, _res, buf) => {
        (req as express.Request & { rawBody?: Buffer }).rawBody = buf;
      },
    }),
  );
  app.use(express.urlencoded({ limit: '10mb', extended: true }));

  // Process-level error handling
  process.on('uncaughtException', (err) => {
    logger.error('Uncaught Exception:', err);
    process.exit(1);
  });

  process.on('unhandledRejection', (reason, promise) => {
    logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
    process.exit(1);
  });

  // Graceful shutdown
  process.on('SIGTERM', async () => {
    logger.log('SIGTERM received, closing gracefully...');
    await app.close();
    process.exit(0);
  });

  const port = configService.get<number>('PORT') ?? 3000;
  await app.listen(port);
  logger.log(`App running on port ${port}`);
}
bootstrap();
