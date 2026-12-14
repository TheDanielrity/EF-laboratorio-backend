import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import type { UsuarioAutenticado } from '../jwt.strategy';

export const ROL_PERSONAL_RESTAURANTES = 'personal-restaurantes';

@Injectable()
export class PersonalRestaurantesGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request & { user?: UsuarioAutenticado }>();
    return request.user?.roles.includes(ROL_PERSONAL_RESTAURANTES) ?? false;
  }
}
