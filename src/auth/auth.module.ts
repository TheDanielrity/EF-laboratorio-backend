import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { JwtAuthGuard } from './jwt-auth.guard';
import { JwtStrategy } from './jwt.strategy';
import { PersonalRestaurantesGuard } from './roles/personal-restaurantes.guard';
import { RecepcionGuard } from './roles/recepcion.guard';

@Module({
  imports: [PassportModule.register({ defaultStrategy: 'jwt', session: false })],
  providers: [JwtStrategy, JwtAuthGuard, PersonalRestaurantesGuard, RecepcionGuard],
  exports: [JwtAuthGuard, PersonalRestaurantesGuard, RecepcionGuard],
})
export class AuthModule {}
