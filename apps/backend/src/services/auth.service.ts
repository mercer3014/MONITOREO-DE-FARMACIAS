import { Injectable } from '@nestjs/common';
import { argon2id, hash, verify } from 'argon2';
import type { InicioSesion } from '../dtos/auth.dto.js';
import type { ContextoCliente, TokensEmitidos } from '../models/sesion.model.js';
import type { UsuarioCuenta, UsuarioSesion } from '../models/usuario.model.js';
import { SesionRepository } from '../repositories/sesion.repository.js';
import { UsuarioRepository } from '../repositories/usuario.repository.js';
import { DURACION_RENOVACION_MS } from '../security/cookies.js';
import { ErrorAplicacion } from '../common/error-aplicacion.js';
import { TokenService } from './token.service.js';

const MAX_INTENTOS = 5;
const BLOQUEO_MS = 15 * 60 * 1000;
const MENSAJE_CREDENCIALES = 'Correo o contraseña incorrectos';

let hashSenuelo: Promise<string> | undefined;

function senuelo(): Promise<string> {
  hashSenuelo ??= hash('senuelo-de-tiempo-no-es-una-clave', { type: argon2id });
  return hashSenuelo;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usuarios: UsuarioRepository,
    private readonly sesiones: SesionRepository,
    private readonly tokens: TokenService,
  ) {}

  async iniciar(
    datos: InicioSesion,
    cliente: ContextoCliente,
  ): Promise<{ usuario: UsuarioSesion; tokens: TokensEmitidos }> {
    const usuario = await this.usuarios.buscarPorCorreo(datos.correo);
    if (!usuario) {
      await verify(await senuelo(), datos.contrasena).catch(() => false);
      throw this.credenciales();
    }

    const bloqueado = usuario.bloqueadoHasta !== null && usuario.bloqueadoHasta.getTime() > Date.now();
    let coincide = false;
    try {
      coincide = await verify(usuario.contrasenaHash, datos.contrasena);
    } catch {
      coincide = false;
    }

    if (bloqueado || !usuario.activo || !coincide) {
      if (!bloqueado && usuario.activo) {
        const intentos = usuario.intentosFallidos + 1;
        const hasta = intentos >= MAX_INTENTOS ? new Date(Date.now() + BLOQUEO_MS) : null;
        await this.usuarios.guardarIntentos(usuario.id, intentos, hasta);
      }
      throw this.credenciales();
    }

    await this.usuarios.registrarAcceso(usuario.id);
    const tokens = await this.emitir(usuario, cliente);
    return { usuario: this.publico(usuario), tokens };
  }

  async renovar(
    tokenPlano: string | undefined,
    cliente: ContextoCliente,
  ): Promise<{ usuario: UsuarioSesion; tokens: TokensEmitidos }> {
    if (!tokenPlano) throw this.sesionInvalida();
    const guardada = await this.sesiones.buscarPorHash(this.tokens.hash(tokenPlano));
    if (!guardada) throw this.sesionInvalida();

    const cuenta = await this.usuarios.buscarPorId(guardada.usuarioId);
    if (!this.cuentaVigente(cuenta)) throw this.sesionInvalida();

    const renovar = this.tokens.nuevoRefresh();
    const rotada = await this.sesiones.rotar({
      sesionId: guardada.id,
      usuarioId: cuenta.id,
      refreshHash: renovar.hash,
      expiraEn: new Date(Date.now() + DURACION_RENOVACION_MS),
      ip: cliente.ip,
      agente: cliente.agente,
    });
    if (!rotada) throw this.sesionInvalida();

    const acceso = await this.tokens.firmarAcceso(cuenta);
    return { usuario: this.publico(cuenta), tokens: { acceso, renovar: renovar.token } };
  }

  async cerrar(tokenPlano: string | undefined): Promise<void> {
    if (!tokenPlano) return;
    await this.sesiones.revocarPorHash(this.tokens.hash(tokenPlano));
  }

  /**
   * Revoca todas las sesiones vigentes del usuario.
   *
   * La operación que desactive una cuenta (todavía no existe) debe llamarlo
   * en el mismo paso en que pone `activo = false`. El guard y `renovar` ya
   * rechazan cuentas inactivas o bloqueadas; este método evita que un token
   * de renovación anterior vuelva a servir si la cuenta se reactiva.
   */
  revocarTodas(usuarioId: string): Promise<void> {
    return this.sesiones.revocarTodas(usuarioId);
  }

  async usuarioActual(id: string): Promise<UsuarioSesion | null> {
    const cuenta = await this.usuarios.buscarPorId(id);
    if (!this.cuentaVigente(cuenta)) return null;
    return this.publico(cuenta);
  }

  /** La sesión no sirve si la cuenta no existe, está inactiva o sigue bloqueada. */
  private cuentaVigente(cuenta: UsuarioCuenta | null): cuenta is UsuarioCuenta {
    if (!cuenta?.activo) return false;
    return !(cuenta.bloqueadoHasta && cuenta.bloqueadoHasta.getTime() > Date.now());
  }

  private async emitir(usuario: UsuarioSesion, cliente: ContextoCliente): Promise<TokensEmitidos> {
    const renovar = this.tokens.nuevoRefresh();
    await this.sesiones.crear({
      usuarioId: usuario.id,
      refreshHash: renovar.hash,
      expiraEn: new Date(Date.now() + DURACION_RENOVACION_MS),
      ip: cliente.ip,
      agente: cliente.agente,
    });
    const acceso = await this.tokens.firmarAcceso(usuario);
    return { acceso, renovar: renovar.token };
  }

  private publico(usuario: UsuarioSesion): UsuarioSesion {
    return { id: usuario.id, nombre: usuario.nombre, correo: usuario.correo, rol: usuario.rol };
  }

  private credenciales(): ErrorAplicacion {
    return new ErrorAplicacion(401, 'credenciales_invalidas', MENSAJE_CREDENCIALES);
  }

  private sesionInvalida(): ErrorAplicacion {
    return new ErrorAplicacion(401, 'sesion_invalida', 'La sesión no es válida.');
  }
}
