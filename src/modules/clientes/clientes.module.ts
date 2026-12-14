import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module';
import { ClientesController } from './clientes.controller';
import { ClientesRepository } from './clientes.repository';
import { ClientesService } from './clientes.service';

@Module({
  imports: [AuthModule],
  controllers: [ClientesController],
  providers: [ClientesRepository, ClientesService],
})
export class ClientesModule {}
