import type { EstadoFarmacia } from "@farmacia/shared";

export const ETIQUETAS_ESTADO: Record<EstadoFarmacia, string> = {
  confirmada: "Confirmada",
  pendiente_revision: "Pendiente de revisión",
  descartada: "Descartada",
};