import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module';
import { RestaurantesController } from './restaurantes.controller';
import { RestaurantesRepository } from './restaurantes.repository';
import { RestaurantesService } from './restaurantes.service';

@Module({
  imports: [AuthModule],
  controllers: [RestaurantesController],
  providers: [RestaurantesRepository, RestaurantesService],
})
export class RestaurantesModule {}
