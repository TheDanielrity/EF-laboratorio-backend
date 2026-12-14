import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { LoggerMiddleware } from './common/middleware/logger.middleware';
import { DatabaseModule } from './database/database.module';
import { HealthController } from './health/health.controller';
import { ClientesModule } from './modules/clientes/clientes.module';
import { MesasModule } from './modules/mesas/mesas.module';
import { ReservasModule } from './modules/reservas/reservas.module';
import { RestaurantesModule } from './modules/restaurantes/restaurantes.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DatabaseModule,
    AuthModule,
    ClientesModule,
    ReservasModule,
    RestaurantesModule,
    MesasModule,
  ],
  controllers: [HealthController],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(LoggerMiddleware).forRoutes('{*path}');
  }
}
