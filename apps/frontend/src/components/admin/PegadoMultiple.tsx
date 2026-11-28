"use client";

import { useMemo, useState } from "react";
import { esquemaCrearFarmacia, type CrearFarmacia, type FuenteUbicacion } from "@farmacia/shared";
import { Boton } from "@/components/ui/Boton";
import { CampoArea } from "@/components/ui/CampoArea";
import { Insignia } from "@/components/ui/Insignia";
import { ErrorClienteApi } from "@/lib/cliente-navegador";
import { interpretarEntrada, origenAFuente } from "@/lib/ubicacion-admin";
import type { CaracteristicaCatalogo } from "@/lib/tipos";
import { crearFarmacia } from "@/services/admin/farmacia.service";
import { resolverUbicacion } from "@/services/admin/ubicacion.service";

type EstadoLinea =
  | { fase: "reconocida"; latitud: number; longitud: number; fuente: FuenteUbicacion; texto: string }
  | { fase: "requiere_resolucion"; texto: string }
  | { fase: "error"; texto: string; mensaje: string }
  | { fase: "resolviendo"; texto: string }
  | { fase: "creada"; codigo: string; texto: string }
  | { fase: "fallo_guardar"; texto: string; mensaje: string };

type Props = {
  catalogo: CaracteristicaCatalogo[];
};

export function PegadoMultiple({ catalogo }: Props) {
  const [bloque, setBloque] = useState("");
  const [lineas, setLineas] = useState<EstadoLinea[]>([]);
  const [procesando, setProcesando] = useState(false);
  const [creando, setCreando] = useState(false);

  const validas = useMemo(
    () => lineas.filter((l): l is Extract<EstadoLinea, { fase: "reconocida" }> => l.fase === "reconocida"),
    [lineas],
  );

  async function analizar() {
    const filas = bloque
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    if (filas.length === 0) return;

    setProcesando(true);
    const resultado: EstadoLinea[] = [];

    for (const texto of filas) {
      const local = interpretarEntrada(texto);
      if (local.ok) {
        resultado.push({
          fase: "reconocida",
          latitud: local.latitud,
          longitud: local.longitud,
          fuente: origenAFuente(local.origen),
          texto,
        });
        continue;
      }
      if (local.motivo === "requiere_resolucion") {
        resultado.push({ fase: "requiere_resolucion", texto });
        continue;
      }
      resultado.push({ fase: "error", texto, mensaje: local.mensaje });
    }

    setLineas(resultado);
    setProcesando(false);

    const pendientes = resultado
      .map((l, i) => (l.fase === "requiere_resolucion" ? i : -1))
      .filter((i) => i >= 0);

    if (pendientes.length === 0) return;

    const resueltos = [...resultado];
    for (const indice of pendientes) {
      const item = resueltos[indice]!;
      if (item.fase !== "requiere_resolucion") continue;
      resueltos[indice] = { fase: "resolviendo", texto: item.texto };
      setLineas([...resueltos]);
      try {
        const remota = await resolverUbicacion(item.texto);
        resueltos[indice] = {
          fase: "reconocida",
          latitud: remota.latitud,
          longitud: remota.longitud,
          fuente: origenAFuente(remota.origen, true),
          texto: item.texto,
        };
      } catch (error) {
        const mensaje =
          error instanceof ErrorClienteApi ? error.error.mensaje : "No se pudo resolver.";
        resueltos[indice] = { fase: "error", texto: item.texto, mensaje };
      }
      setLineas([...resueltos]);
    }
  }

  async function crearTodas() {
    if (validas.length === 0) return;
    setCreando(true);
    const actualizado = [...lineas];

    for (let i = 0; i < actualizado.length; i++) {
      const linea = actualizado[i]!;
      if (linea.fase !== "reconocida") continue;

      const cuerpo: CrearFarmacia = {
        latitud: linea.latitud,
        longitud: linea.longitud,
        fuente: linea.fuente,
        enlaceOriginal: linea.texto.startsWith("http") ? linea.texto : undefined,
        estado: "confirmada",
        caracteristicas: Object.fromEntries(catalogo.map((c) => [c.codigo, null])),
      };
      const validado = esquemaCrearFarmacia.safeParse(cuerpo);
      if (!validado.success) {
        actualizado[i] = {
          fase: "fallo_guardar",
          texto: linea.texto,
          mensaje: "Datos no válidos.",
        };
        setLineas([...actualizado]);
        continue;
      }
      try {
        const creada = await crearFarmacia(validado.data);
        actualizado[i] = { fase: "creada", codigo: creada.codigo, texto: linea.texto };
      } catch (error) {
        actualizado[i] = {
          fase: "fallo_guardar",
          texto: linea.texto,
          mensaje: error instanceof ErrorClienteApi ? error.error.mensaje : "Error al guardar.",
        };
      }
      setLineas([...actualizado]);
    }
    setCreando(false);
  }

  return (
    <div className="flex flex-col gap-4">
      <CampoArea
        etiqueta="Pegado múltiple"
        ayuda="Una ubicación por línea, como se copian del grupo de WhatsApp."
        value={bloque}
        onChange={(e) => setBloque(e.target.value)}
        rows={8}
        placeholder={"-17.759747, -63.182381\nhttps://maps.app.goo.gl/…"}
      />
      <div className="flex flex-wrap gap-2">
        <Boton type="button" onClick={() => void analizar()} disabled={procesando || !bloque.trim()}>
          {procesando ? "Analizando…" : "Previsualizar"}
        </Boton>
        <Boton
          type="button"
          variante="secundario"
          onClick={() => void crearTodas()}
          disabled={creando || validas.length === 0}
        >
          {creando ? "Creando…" : `Crear ${validas.length} válidas`}
        </Boton>
      </div>

      {lineas.length > 0 ? (
        <div className="overflow-x-auto rounded-superficie border border-gris-200">
          <table className="w-full min-w-[32rem] border-collapse text-left text-sm">
            <thead className="bg-gris-050 text-xs font-semibold text-gris-700">
              <tr>
                <th className="px-3 py-2">Línea</th>
                <th className="px-3 py-2">Estado</th>
                <th className="px-3 py-2">Detalle</th>
              </tr>
            </thead>
            <tbody>
              {lineas.map((linea, i) => (
                <tr key={`${i}-${linea.texto.slice(0, 24)}`} className="border-t border-gris-200">
                  <td className="max-w-[14rem] truncate px-3 py-2 text-xs text-gris-700">
                    {linea.texto}
                  </td>
                  <td className="px-3 py-2">
                    <Insignia tono={insignia(linea.fase)}>{etiquetaFase(linea.fase)}</Insignia>
                  </td>
                  <td className="px-3 py-2 text-gris-600">
                    {linea.fase === "reconocida"
                      ? `${linea.latitud.toFixed(5)}, ${linea.longitud.toFixed(5)}`
                      : linea.fase === "creada"
                        ? linea.codigo
                        : linea.fase === "error" || linea.fase === "fallo_guardar"
                          ? linea.mensaje
                          : linea.fase === "resolviendo"
                            ? "Resolviendo…"
                            : "Pendiente de resolver"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}

function etiquetaFase(fase: EstadoLinea["fase"]): string {
  switch (fase) {
    case "reconocida":
      return "Reconocida";
    case "requiere_resolucion":
      return "Requiere resolución";
    case "resolviendo":
      return "Resolviendo";
    case "error":
      return "Error";
    case "creada":
      return "Creada";
    case "fallo_guardar":
      return "Fallo al guardar";
  }
}

function insignia(fase: EstadoLinea["fase"]) {
  if (fase === "reconocida") return "si" as const;
  if (fase === "creada") return "si" as const;
  if (fase === "error" || fase === "fallo_guardar") return "aviso" as const;
  if (fase === "requiere_resolucion" || fase === "resolviendo") return "sinDato" as const;
  return "neutro" as const;
}