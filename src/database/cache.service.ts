import { Inject, Injectable, Logger } from '@nestjs/common';
import type Redis from 'ioredis';
import { REDIS_CLIENT } from './database.tokens';

@Injectable()
export class CacheService {
  private readonly logger = new Logger(CacheService.name);

  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

  async obtenerOConsultar<T>(clave: string, consultar: () => Promise<T>): Promise<T> {
    try {
      const valor = await this.redis.get(clave);
      if (valor !== null) return JSON.parse(valor) as T;
    } catch {
      this.logger.warn('Caché no disponible, se consultará SQL Server');
    }

    const datos = await consultar();
    try {
      await this.redis.set(clave, JSON.stringify(datos), 'EX', 300);
    } catch {
      this.logger.warn('No se pudo guardar la respuesta en Redis');
    }

    return datos;
  }

  async eliminar(clave: string) {
    try {
      await this.redis.del(clave);
    } catch {
      this.logger.warn(`No se pudo invalidar la caché ${clave}`);
    }
  }
}

export const claveCatalogoRestaurantes = 'restaurantes:lista';
export const claveMesas = (idRestaurante: number) => `restaurante:${idRestaurante}:mesas`;
