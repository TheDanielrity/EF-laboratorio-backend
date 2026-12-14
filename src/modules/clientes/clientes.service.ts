import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import sql from 'mssql';
import { validarCambios, validarId } from '../../common/validacion';
import { ClientesRepository } from './clientes.repository';
import type { ActualizarClienteDto } from './dto/actualizar-cliente.dto';
import type { CrearClienteDto } from './dto/crear-cliente.dto';

@Injectable()
export class ClientesService {
  constructor(@Inject(ClientesRepository) private readonly repositorio: ClientesRepository) {}

  crear(dto: CrearClienteDto) {
    return this.guardar(() => this.repositorio.crear(dto));
  }

  actualizar(id: number, dto: ActualizarClienteDto) {
    validarId(id);
    validarCambios(dto);
    return this.guardar(() => this.repositorio.actualizar(id, dto));
  }

  async eliminar(id: number) {
    validarId(id);
    try {
      if (!(await this.repositorio.eliminar(id))) throw new NotFoundException('Cliente no encontrado');
    } catch (error) {
      if (error instanceof sql.RequestError && Number(error.number) === 547) {
        throw new ConflictException('El cliente tiene reservas y no se puede eliminar');
      }
      throw error;
    }
  }

  private async guardar<T>(persistir: () => Promise<T | undefined>): Promise<T> {
    try {
      const cliente = await persistir();
      if (!cliente) throw new NotFoundException('Cliente no encontrado');
      return cliente;
    } catch (error) {
      if (error instanceof sql.RequestError && [2601, 2627].includes(Number(error.number))) {
        throw new ConflictException('El correo ya está registrado');
      }
      throw error;
    }
  }
}
