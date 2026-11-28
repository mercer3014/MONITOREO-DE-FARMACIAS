import { esquemaFiltroFarmacias } from '@farmacia/shared';
import { z } from 'zod';

export {
  esquemaActualizarFarmacia,
  esquemaCrearFarmacia,
  esquemaFiltroFarmacias,
  type ActualizarFarmacia,
  type CrearFarmacia,
  type FiltroFarmacias,
} from '@farmacia/shared';

export const esquemaFiltroPublico = esquemaFiltroFarmacias.pick({ q: true, bbox: true });
export type FiltroPublico = z.infer<typeof esquemaFiltroPublico>;

export const esquemaId = z.uuid();
export const esquemaCodigo = z.string().trim().regex(/^F-\d+$/, 'El código no es válido.');
