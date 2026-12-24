import {
  type ArgumentsHost,
  Catch,
  ConflictException,
  type ExceptionFilter,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import { mongo } from 'mongoose';

/** Turns "this value already exists" database errors into a clear 409 answer. */
@Catch(mongo.MongoServerError)
export class MongoErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(MongoErrorFilter.name);

  catch(error: mongo.MongoServerError, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    if (error.code === 11000) {
      const field =
        Object.keys((error.keyPattern as object | undefined) ?? {})[0] ??
        'value';
      const body = new ConflictException(`That ${field} is already in use.`);
      res.status(body.getStatus()).json(body.getResponse());
      return;
    }
    this.logger.error(error.message, error.stack);
    const body = new InternalServerErrorException();
    res.status(body.getStatus()).json(body.getResponse());
  }
}
