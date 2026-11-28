import type { CampoAdicional, GuardarCampo } from "@farmacia/shared";
import { pedirCliente } from "@/lib/cliente-navegador";

export function listarCampos(): Promise<CampoAdicional[]> {
  return pedirCliente("/admin/campos");
}

export function crearCampo(datos: GuardarCampo): Promise<unknown> {
  return pedirCliente("/admin/campos", { method: "POST", body: JSON.stringify(datos) });
}

export function actualizarCampo(id: number, datos: GuardarCampo): Promise<unknown> {
  return pedirCliente(`/admin/campos/${id}`, { method: "PUT", body: JSON.stringify(datos) });
}

export function desactivarCampo(id: number): Promise<unknown> {
  return pedirCliente(`/admin/campos/${id}`, { method: "DELETE" });
}
