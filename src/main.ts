import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.setGlobalPrefix('api/v1');
  app.enableCors();
  const config = app.get(ConfigService);
  const port = config.get<number>('port') ?? 3003;

  await app.listen(port);
  console.log(`🤖 Job Copilot running on http://localhost:${port}/api/v1`);
}
bootstrap();
