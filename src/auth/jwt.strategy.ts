import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { passportJwtSecret } from 'jwks-rsa';
import { ExtractJwt, Strategy } from 'passport-jwt';

export interface UsuarioAutenticado {
  id: string;
  roles: string[];
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    const url = (process.env.KEYCLOAK_URL || 'http://localhost:8080').replace(/\/+$/, '');
    const realm = process.env.KEYCLOAK_REALM || 'restaurante-realm';
    const issuer = `${url}/realms/${realm}`;

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKeyProvider: passportJwtSecret({
        jwksUri: process.env.KEYCLOAK_JWKS_URL || `${issuer}/protocol/openid-connect/certs`,
        cache: true,
        rateLimit: true,
      }),
      issuer,
      audience: process.env.KEYCLOAK_CLIENT_ID || 'restaurante-api',
      algorithms: ['RS256'],
    });
  }

  validate(payload: { sub?: string; exp?: number; realm_access?: { roles?: unknown } }): UsuarioAutenticado {
    if (!payload.sub || typeof payload.exp !== 'number') throw new UnauthorizedException();
    const roles = payload.realm_access?.roles;
    return {
      id: payload.sub,
      roles: Array.isArray(roles) ? roles.filter((role): role is string => typeof role === 'string') : [],
    };
  }
}
