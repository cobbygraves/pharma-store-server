import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';
import cookieParser from 'cookie-parser';
import * as express from 'express';
import { AllExceptionsFilter } from './filters/http-exception.filter';
import { logger } from 'src/lib/util';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  app.useGlobalFilters(app.get(AllExceptionsFilter));

  // CORS configuration
  app.enableCors({
    origin: (origin, callback) => {
      // Allow localhost for development and HTTPS for production
      const isLocalhost = origin?.startsWith('http://localhost:');
      const isHttps = origin?.startsWith('https://');

      if (isLocalhost || isHttps) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  // Cookie parser middleware
  app.use(cookieParser());

  // JSON and URL-encoded payload limits
  app.use(express.json({ limit: '10mb' }));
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
