import 'dotenv/config';
import { join } from 'path';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { validateEnv } from './common/validate-env';

async function bootstrap() {
  validateEnv();

  // rawBody keeps the unparsed request body available as `req.rawBody`, which
  // Stripe webhook signature verification requires. JSON parsing still applies
  // to every other route.
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    rawBody: true,
  });

  // Security headers. The SPA's HTML document is served by the frontend
  // container, so its Content-Security-Policy belongs there, not on this API.
  // Cross-origin resource policy is relaxed so the frontend origin can embed
  // images served from /uploads.
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  const uploadDir = process.env.UPLOAD_DIR ?? './uploads';
  app.useStaticAssets(join(process.cwd(), uploadDir), {
    prefix: '/uploads',
  });

  app.enableCors({
    origin: process.env.FRONTEND_URL ?? 'http://localhost:5173',
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Swagger exposes the full API surface, so it is only mounted outside
  // production. SWAGGER_PATH may still be set to an empty string to disable it
  // in non-production environments as well.
  const swaggerPath = process.env.SWAGGER_PATH ?? 'swagger';
  if (process.env.NODE_ENV !== 'production' && swaggerPath) {
    const config = new DocumentBuilder()
      .setTitle('Cheebo API')
      .setDescription('The Cheebo backend API documentation')
      .setVersion('1.0')
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup(swaggerPath, app, document);
  }

  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
