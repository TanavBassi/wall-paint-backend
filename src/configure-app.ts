import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { MongoErrorFilter } from './common/mongo-error.filter.js';
import type { Env } from './config/env.js';

/** Settings shared by the real server and the tests, so both behave the same. */
export function configureApp(app: NestExpressApplication) {
  const config = app.get<ConfigService<Env, true>>(ConfigService);

  app.set('trust proxy', config.get('TRUST_PROXY', { infer: true }));
  app.setGlobalPrefix('api');
  app.use(helmet());
  // Only our own website may call the API from a browser.
  const origins = config
    .get('CLIENT_ORIGIN', { infer: true })
    .split(',')
    .map((o) => o.trim());
  app.enableCors({ origin: origins, maxAge: 3600 });
  // Wall outlines can be long, so this is larger than the usual 100 KB.
  app.useBodyParser('json', { limit: '4mb' });
  // Private answers are never stored by a browser or proxy. Public lists change this for themselves.
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  // Checks every request body against its DTO, and refuses fields the DTO does not have.
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.useGlobalFilters(new MongoErrorFilter());

  const openApi = new DocumentBuilder()
    .setTitle('Wall Paint Visualizer API')
    .setDescription(
      'Log in, copy the token, press Authorize and paste it to try the private routes.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, () =>
    SwaggerModule.createDocument(app, openApi),
  );
}
