import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import sql from 'mssql';
import { validarCambios, validarId } from '../../common/validacion';
import { CacheService, claveMesas } from '../../database/cache.service';
import type { ActualizarMesaDto } from './dto/actualizar-mesa.dto';
import type { CrearMesaDto } from './dto/crear-mesa.dto';
import { MesasRepository, type Mesa } from './mesas.repository';

function representarMesa(mesa: Mesa) {
  const activo = mesa.activo ?? true;
  return {
    ...mesa,
    activo,
    _links: activo ? {
      reservar: {
        href: '/api/reservas',
        method: 'POST',
        auth: true,
        fields: {
          id_mesa: { value: mesa.id_mesa },
          id_cliente: { required: true },
          fecha_hora_inicio: { required: true },
          fecha_hora_fin: { required: true },
          cantidad_personas: { required: true, max: mesa.capacidad },
        },
      },
    } : {},
  };
}

@Injectable()
export class MesasService {
  constructor(
    @Inject(MesasRepository) private readonly repositorio: MesasRepository,
    private readonly cache: CacheService,
  ) {}

  async listar(id: number) {
    validarId(id);
    const mesas = await this.cache.obtenerOConsultar(claveMesas(id), async () => {
      const filas = await this.repositorio.listar(id);
      if (!filas) throw new NotFoundException('Restaurante no encontrado');
      return filas;
    });
    return mesas.map(representarMesa);
  }

  crear(id: number, dto: CrearMesaDto) {
    validarId(id);
    return this.guardar(id, () => this.repositorio.crear(id, dto), 'Restaurante activo no encontrado');
  }

  actualizar(id: number, idMesa: number, dto: ActualizarMesaDto) {
    validarId(id);
    validarId(idMesa);
    validarCambios(dto);
    return this.guardar(id, () => this.repositorio.actualizar(id, idMesa, dto), 'Mesa no encontrada en el restaurante');
  }

  private async guardar(id: number, persistir: () => Promise<Mesa | undefined>, mensaje404: string) {
    let mesa: Mesa | undefined;
    try {
      mesa = await persistir();
    } catch (error) {
      if (error instanceof sql.RequestError && [2601, 2627].includes(Number(error.number))) {
        throw new ConflictException('Ese número de mesa ya existe en el restaurante');
      }
      throw error;
    }
    if (!mesa) throw new NotFoundException(mensaje404);
    await this.cache.eliminar(claveMesas(id));
    return representarMesa(mesa);
  }
}
