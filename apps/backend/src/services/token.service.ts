import { Injectable } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { JwtService } from '@nestjs/jwt';
import type { UsuarioSesion } from '../models/usuario.model.js';
import { DURACION_ACCESO_JWT } from '../security/cookies.js';

@Injectable()
export class TokenService {
  constructor(private readonly jwt: JwtService) {}

  firmarAcceso(usuario: Pick<UsuarioSesion, 'id' | 'rol'>): Promise<string> {
    return this.jwt.signAsync({ sub: usuario.id, rol: usuario.rol }, { expiresIn: DURACION_ACCESO_JWT });
  }

  nuevoRefresh(): { token: string; hash: string } {
    const token = randomBytes(32).toString('base64url');
    return { token, hash: this.hash(token) };
  }

  hash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
