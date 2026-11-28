import { HttpException } from '@nestjs/common';

/** Error de negocio con el código que la API expone en `ErrorApi`. */
export class ErrorAplicacion extends HttpException {
  readonly codigo: string;

  constructor(
    estado: number,
    codigo: string,
    mensaje: string,
    detalles?: unknown,
    /** Solo la validación de esquema debe marcarlo. El filtro no copia `detalles` si es falso. */
    esValidacion = false,
  ) {
    super({ codigo, mensaje, detalles, esValidacion }, estado);
    this.codigo = codigo;
  }
}
