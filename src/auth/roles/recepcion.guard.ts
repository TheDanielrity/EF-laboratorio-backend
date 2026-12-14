import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import type { UsuarioAutenticado } from '../jwt.strategy';
import { ROL_PERSONAL_RESTAURANTES } from './personal-restaurantes.guard';

export const ROL_RECEPCIONISTA = 'recepcionista';

@Injectable()
export class RecepcionGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request & { user?: UsuarioAutenticado }>();
    return request.user?.roles.some((rol) => rol === ROL_RECEPCIONISTA || rol === ROL_PERSONAL_RESTAURANTES) ?? false;
  }
}
