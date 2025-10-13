import { NestFactory, Reflector } from '@nestjs/core';
import { AppModule } from './app.module';
import { ClassSerializerInterceptor, ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Seguridad y CORS
  app.use(helmet());
  app.enableCors();

  // Prefijo global
  const globalPrefix = process.env.GLOBAL_PREFIX || 'api';
  app.setGlobalPrefix(globalPrefix);

  // Pipes globales
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // elimina props no permitidas
      forbidNonWhitelisted: true, // lanza si mandan props extras
      transform: true, // transforma a los DTOs
      transformOptions: {
        enableImplicitConversion: true, // Ayuda a transformar query params
      },
    }),
  );

  app.useGlobalInterceptors(
    new ClassSerializerInterceptor(app.get(Reflector), {
      excludeExtraneousValues: true,
    }),
  );

  // Swagger
  const swaggerPath = process.env.SWAGGER_PATH || '/docs';
  const config = new DocumentBuilder()
    .setTitle('Tickets API')
    .setDescription('API for events, users, tickets and purchases')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup(swaggerPath, app, document);

  const port = Number(process.env.PORT) || 3000;
  await app.listen(port);

  console.log(
    `Server running on http://localhost:${port}/${globalPrefix} | Swagger: http://localhost:${port}${swaggerPath}`,
  );
}
void bootstrap();
