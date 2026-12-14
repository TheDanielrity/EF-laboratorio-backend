import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module';
import { MesasController } from './mesas.controller';
import { MesasRepository } from './mesas.repository';
import { MesasService } from './mesas.service';

@Module({
  imports: [AuthModule],
  controllers: [MesasController],
  providers: [MesasRepository, MesasService],
})
export class MesasModule {}
