import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { ApiTags } from '@nestjs/swagger';
import type { Connection } from 'mongoose';
import { Public } from '../common/public.decorator.js';

export class HealthDto {
  status: string;
}

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  /** Says whether the server and its database are working. The pipeline calls this after a release. */
  @Public()
  @Get()
  async check(): Promise<HealthDto> {
    try {
      await this.connection.db!.command({ ping: 1 }, { timeoutMS: 5000 });
    } catch {
      throw new ServiceUnavailableException('The database is not reachable.');
    }
    return { status: 'ok' };
  }
}
