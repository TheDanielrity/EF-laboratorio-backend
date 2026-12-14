import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module';
import { ReservasController } from './reservas.controller';
import { ReservasRepository } from './reservas.repository';
import { ReservasService } from './reservas.service';

@Module({
  imports: [AuthModule],
  controllers: [ReservasController],
  providers: [ReservasRepository, ReservasService],
})
export class ReservasModule {}
