import {
  BadRequestException, ConflictException, Inject, Injectable,
  NotFoundException, ServiceUnavailableException,
} from '@nestjs/common';
import type Redis from 'ioredis';
import sql from 'mssql';
import { ReservaFactory } from '../../common/factories/reserva.factory';
import { validarCambios, validarId } from '../../common/validacion';
import { CacheService, claveMesas } from '../../database/cache.service';
import { REDIS_CLIENT } from '../../database/database.tokens';
import type { ActualizarReservaDto } from './dto/actualizar-reserva.dto';
import type { CrearReservaDto } from './dto/crear-reserva.dto';
import { ReservasRepository, type ReservaFila } from './reservas.repository';

@Injectable()
export class ReservasService {
  constructor(
    @Inject(ReservasRepository) private readonly repositorio: ReservasRepository,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    private readonly cache: CacheService,
  ) {}

  async listar() {
    return (await this.repositorio.listar()).map(ReservaFactory.crear);
  }

  async crear(dto: CrearReservaDto) {
    const inicio = new Date(dto.fecha_hora_inicio);
    const fin = new Date(dto.fecha_hora_fin);
    if (!(fin > inicio) || inicio.getUTCFullYear() < 1 || fin.getUTCFullYear() > 9999) {
      throw new BadRequestException('Indique un intervalo válido con fin posterior al inicio');
    }

    const fecha = inicio.toISOString().slice(0, 10);
    const clave = `lock:mesa:${dto.id_mesa}:${fecha}`;
    let bloqueo: 'OK' | null;
    try {
      bloqueo = await this.redis.set(clave, '1', 'EX', 10, 'NX');
    } catch {
      throw new ServiceUnavailableException('Redis no está disponible para registrar la reserva');
    }
    if (!bloqueo) {
      throw new ConflictException('Hay una solicitud reciente para esta mesa. Reintente en unos segundos');
    }

    // El bloqueo expira solo. SQL Server comprueba los cruces durante la transacción.
    return this.guardar(() => this.repositorio.registrar(dto, inicio, fin));
  }

  actualizar(id: number, dto: ActualizarReservaDto) {
    validarId(id);
    validarCambios(dto);

    const inicio = dto.fecha_hora_inicio === undefined ? undefined : new Date(dto.fecha_hora_inicio);
    const fin = dto.fecha_hora_fin === undefined ? undefined : new Date(dto.fecha_hora_fin);
    const personas = dto.cantidad_personas;
    const cancelar = dto.estado === 'CANCELADA';
    if (cancelar && (inicio || fin || personas !== undefined)) {
      throw new BadRequestException('Envíe solo el estado para cancelar la reserva');
    }

    for (const fecha of [inicio, fin]) {
      if (fecha && !(fecha.getUTCFullYear() >= 1 && fecha.getUTCFullYear() <= 9999)) {
        throw new BadRequestException('Fecha fuera del rango admitido');
      }
    }

    return this.guardar(() => this.repositorio.actualizar(id, { inicio, fin, personas, cancelar }));
  }

  private async guardar(persistir: () => Promise<ReservaFila>) {
    try {
      const fila = await persistir();
      await this.cache.eliminar(claveMesas(fila.id_restaurante));
      return ReservaFactory.crear(fila);
    } catch (error) {
      if (error instanceof sql.RequestError) {
        switch (Number(error.number)) {
          case 50001:
          case 50003: throw new BadRequestException(error.message);
          case 50002:
          case 50004:
          case 50007: throw new NotFoundException(error.message);
          case 50005:
          case 50006:
          case 50008: throw new ConflictException(error.message);
        }
      }
      throw error;
    }
  }
}
