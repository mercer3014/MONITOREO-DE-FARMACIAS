import { z } from 'zod';

export {
  esquemaActualizarUsuario,
  esquemaCambiarMiContrasena,
  esquemaCrearUsuario,
  esquemaFiltroBitacora,
  esquemaGuardarCampo,
  esquemaGuardarRol,
  esquemaRestablecerContrasena,
  type ActualizarUsuario,
  type CambiarMiContrasena,
  type CrearUsuario,
  type FiltroBitacora,
  type GuardarCampo,
  type GuardarRol,
} from '@farmacia/shared';

export const esquemaFiltroUsuarios = z.object({
  q: z.string().trim().max(120).optional(),
  pagina: z.coerce.number().int().min(1).default(1),
  porPagina: z.coerce.number().int().min(1).max(100).default(50),
});
export type FiltroUsuarios = z.infer<typeof esquemaFiltroUsuarios>;

export const esquemaIdNumerico = z.coerce.number().int().positive();
