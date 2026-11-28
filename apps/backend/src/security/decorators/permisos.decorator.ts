import { SetMetadata } from '@nestjs/common';
import type { CodigoPermiso } from '@farmacia/shared';

export const PERMISOS_CLAVE = 'permisos_requeridos';

/** Basta con uno de los códigos (OR). */
export const Permisos = (...codigos: CodigoPermiso[]) => SetMetadata(PERMISOS_CLAVE, codigos);
