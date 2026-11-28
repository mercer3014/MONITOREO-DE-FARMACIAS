import { SetMetadata } from '@nestjs/common';
import type { Rol } from '@farmacia/shared';

export const ROLES_CLAVE = 'roles_requeridos';

export const Roles = (...roles: Rol[]) => SetMetadata(ROLES_CLAVE, roles);
