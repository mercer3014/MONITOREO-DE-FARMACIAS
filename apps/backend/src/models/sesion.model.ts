export interface SesionGuardada {
  id: string;
  usuarioId: string;
  expiraEn: Date;
  revocadaEn: Date | null;
}

export interface ContextoCliente {
  ip?: string | null;
  agente?: string | null;
}

export interface TokensEmitidos {
  acceso: string;
  renovar: string;
}
