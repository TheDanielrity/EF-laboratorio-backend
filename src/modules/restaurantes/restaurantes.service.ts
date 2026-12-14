import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { validarCambios, validarId } from '../../common/validacion';
import { CacheService, claveCatalogoRestaurantes, claveMesas } from '../../database/cache.service';
import type { ActualizarRestauranteDto } from './dto/actualizar-restaurante.dto';
import type { CrearRestauranteDto } from './dto/crear-restaurante.dto';
import { RestaurantesRepository, type Restaurante } from './restaurantes.repository';

function representarRestaurante(restaurante: Restaurante) {
  const mesasHref = `/api/restaurantes/${restaurante.id_restaurante}/mesas`;
  return {
    ...restaurante,
    _links: {
      mesas: { href: mesasHref, method: 'GET' },
    },
  };
}

@Injectable()
export class RestaurantesService {
  constructor(
    @Inject(RestaurantesRepository) private readonly repositorio: RestaurantesRepository,
    private readonly cache: CacheService,
  ) {}

  async listar() {
    const restaurantes = await this.cache.obtenerOConsultar(claveCatalogoRestaurantes, () => this.repositorio.listar());
    return restaurantes.map(representarRestaurante);
  }

  async crear(dto: CrearRestauranteDto) {
    const restaurante = await this.repositorio.crear(dto);
    await this.cache.eliminar(claveCatalogoRestaurantes);
    const respuesta = representarRestaurante(restaurante);
    return {
      ...respuesta,
      _links: {
        ...respuesta._links,
        registrarMesa: { href: respuesta._links.mesas.href, method: 'POST', auth: true },
      },
    };
  }

  async actualizar(id: number, dto: ActualizarRestauranteDto) {
    validarId(id);
    validarCambios(dto);
    const restaurante = await this.repositorio.actualizar(id, dto);
    if (!restaurante) throw new NotFoundException('Restaurante no encontrado');

    await Promise.all([
      this.cache.eliminar(claveCatalogoRestaurantes),
      ...(dto.activo !== undefined ? [this.cache.eliminar(claveMesas(id))] : []),
    ]);
    return restaurante.activo ? representarRestaurante(restaurante) : { ...restaurante, _links: {} };
  }
}
