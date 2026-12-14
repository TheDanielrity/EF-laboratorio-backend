import { Global, Inject, Module, OnApplicationShutdown } from '@nestjs/common';
import Redis from 'ioredis';
import sql from 'mssql';
import { CacheService } from './cache.service';
import { MSSQL_CONNECTION, REDIS_CLIENT } from './database.tokens';

@Global()
@Module({
  providers: [
    {
      provide: MSSQL_CONNECTION,
      useFactory: () => {
        const pool = new sql.ConnectionPool({
          server: process.env.DB_HOST || '127.0.0.1',
          port: Number(process.env.DB_PORT || 1433),
          user: process.env.DB_USER,
          password: process.env.DB_PASSWORD,
          database: process.env.DB_NAME || 'RestauranteReservasDB',
          options: { encrypt: true, trustServerCertificate: true, useUTC: true },
          connectionTimeout: 3000,
          requestTimeout: 5000,
        });
        pool.on('error', () => undefined);
        return pool;
      },
    },
    {
      provide: REDIS_CLIENT,
      useFactory: () => {
        const redis = new Redis({
          host: process.env.REDIS_HOST || '127.0.0.1',
          port: Number(process.env.REDIS_PORT || 6379),
          connectTimeout: 2000,
          commandTimeout: 2000,
          enableOfflineQueue: false,
          maxRetriesPerRequest: 0,
        });
        redis.on('error', () => undefined);
        return redis;
      },
    },
    CacheService,
  ],
  exports: [MSSQL_CONNECTION, REDIS_CLIENT, CacheService],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(
    @Inject(MSSQL_CONNECTION) private readonly sqlPool: sql.ConnectionPool,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
  ) {}

  async onApplicationShutdown() {
    this.redis.disconnect();
    await this.sqlPool.close();
  }
}
