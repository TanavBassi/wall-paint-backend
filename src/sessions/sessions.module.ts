import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { VisitSession, VisitSessionSchema } from './session.schema.js';
import { SessionsController } from './sessions.controller.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: VisitSession.name, schema: VisitSessionSchema },
    ]),
  ],
  controllers: [SessionsController],
})
export class SessionsModule {}
