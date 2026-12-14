import { Controller, Get, Inject, ServiceUnavailableException } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiServiceUnavailableResponse, ApiTags } from '@nestjs/swagger';
import type Redis from 'ioredis';
import type sql from 'mssql';
import { MSSQL_CONNECTION, REDIS_CLIENT } from '../database/database.tokens';

@ApiTags('Salud')
@Controller('health')
export class HealthController {
  constructor(
    @Inject(MSSQL_CONNECTION) private readonly pool: sql.ConnectionPool,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Verificar API, SQL Server y Redis' })
  @ApiOkResponse({ description: 'La API y sus dependencias están disponibles.' })
  @ApiServiceUnavailableResponse({
    description: 'SQL Server o Redis no responde.',
    schema: {
      type: 'object',
      example: {
        statusCode: 503,
        message: 'SQL Server o Redis no responde',
        path: '/api/health',
        api: 'ok',
        sqlServer: 'ok',
        redis: 'no disponible',
      },
    },
  })
  async verificar() {
    const [db, cache] = await Promise.allSettled([
      this.pool.connect().then((pool) => pool.request().query('SELECT 1 AS ok')),
      this.redis.ping(),
    ]);
    const servicioDisponible = db.status === 'fulfilled' && cache.status === 'fulfilled' && cache.value === 'PONG';
    const resultado = {
      api: 'ok',
      sqlServer: db.status === 'fulfilled' ? 'ok' : 'no disponible',
      redis: cache.status === 'fulfilled' && cache.value === 'PONG' ? 'ok' : 'no disponible',
      _links: {
        restaurantes: { href: '/api/restaurantes', method: 'GET' },
        reservas: { href: '/api/reservas', method: 'GET', auth: true },
        registrarCliente: { href: '/api/clientes', method: 'POST', auth: true },
      },
    };
    if (!servicioDisponible) {
      throw new ServiceUnavailableException({ ...resultado, message: 'SQL Server o Redis no responde' });
    }
    return resultado;
  }
}
