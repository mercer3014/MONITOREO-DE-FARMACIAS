import { SetMetadata } from '@nestjs/common';

export const OMITIR_CAMBIO_CONTRASENA = 'omitir_cambio_contrasena';

/** La ruta sigue disponible cuando la cuenta debe cambiar la contraseña. */
export const OmitirCambioContrasena = () => SetMetadata(OMITIR_CAMBIO_CONTRASENA, true);
