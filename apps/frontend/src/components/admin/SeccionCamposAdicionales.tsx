"use client";

import { CaretRight } from "@phosphor-icons/react";
import { useState } from "react";
import type { CampoAdicional } from "@farmacia/shared";
import { Campo } from "@/components/ui/Campo";
import { CampoArea } from "@/components/ui/CampoArea";
import { CampoSelect } from "@/components/ui/CampoSelect";
import { Insignia } from "@/components/ui/Insignia";
import { SelectorCaracteristica } from "@/components/admin/SelectorCaracteristica";

type Props = {
  campos: CampoAdicional[];
  valores: Record<string, string>;
  alCambiar: (codigo: string, valor: string) => void;
};

export function SeccionCamposAdicionales({ campos, valores, alCambiar }: Props) {
  const hayDatos = campos.some((campo) => (valores[campo.codigo] ?? "").trim() !== "");
  const [abierta, setAbierta] = useState(hayDatos);

  if (campos.length === 0) return null;

  return (
    <details
      className="rounded-superficie border border-gris-200"
      open={abierta}
      onToggle={(evento) => setAbierta(evento.currentTarget.open)}
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-semibold [&::-webkit-details-marker]:hidden">
        <CaretRight
          size={16}
          aria-hidden="true"
          className={abierta ? "rotate-90" : undefined}
        />
        Información adicional (opcional)
      </summary>
      <div className="flex flex-col gap-4 border-t border-gris-200 px-4 py-4">
        {campos.map((campo) => (
          <ControlCampo
            key={campo.codigo}
            campo={campo}
            valor={valores[campo.codigo] ?? ""}
            alCambiar={(valor) => alCambiar(campo.codigo, valor)}
          />
        ))}
      </div>
    </details>
  );
}

function MarcaPrivada({ publico }: { publico: boolean }) {
  if (publico) return null;
  return <Insignia tono="neutro">Solo en el panel</Insignia>;
}

function ControlCampo({
  campo,
  valor,
  alCambiar,
}: {
  campo: CampoAdicional;
  valor: string;
  alCambiar: (valor: string) => void;
}) {
  if (campo.tipo === "si_no") {
    return (
      <div className="flex flex-col gap-1">
        <SelectorCaracteristica
          nombre={campo.etiqueta}
          marca={<MarcaPrivada publico={campo.visiblePublico} />}
          valor={valor === "si" ? true : valor === "no" ? false : null}
          alCambiar={(siguiente) => alCambiar(siguiente === true ? "si" : siguiente === false ? "no" : "")}
        />
        {campo.ayuda ? <p className="text-xs text-gris-600">{campo.ayuda}</p> : null}
      </div>
    );
  }

  if (campo.tipo === "opcion") {
    return (
      <div>
        <div className="mb-1.5 flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold">{campo.etiqueta}</span>
          <MarcaPrivada publico={campo.visiblePublico} />
        </div>
        <CampoSelect
          etiqueta={campo.etiqueta}
          ocultarEtiqueta
          ayuda={campo.ayuda}
          value={valor}
          opciones={[
            { valor: "", etiqueta: "Sin dato" },
            ...(campo.opciones ?? []).map((opcion) => ({ valor: opcion, etiqueta: opcion })),
          ]}
          onChange={(evento) => alCambiar(evento.target.value)}
        />
      </div>
    );
  }

  if (campo.tipo === "texto_largo") {
    return (
      <div>
        <div className="mb-1.5 flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold">{campo.etiqueta}</span>
          <MarcaPrivada publico={campo.visiblePublico} />
        </div>
        <CampoArea
          etiqueta={campo.etiqueta}
          ocultarEtiqueta
          ayuda={campo.ayuda}
          rows={3}
          value={valor}
          onChange={(evento) => alCambiar(evento.target.value)}
        />
      </div>
    );
  }

  const tipoInput =
    campo.tipo === "numero" ? "number" : campo.tipo === "fecha" ? "date" : campo.tipo === "telefono" ? "tel" : "text";

  return (
    <div>
      <div className="mb-1.5 flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold">{campo.etiqueta}</span>
        <MarcaPrivada publico={campo.visiblePublico} />
      </div>
      <Campo
        etiqueta={campo.etiqueta}
        ocultarEtiqueta
        ayuda={campo.ayuda}
        type={tipoInput}
        inputMode={campo.tipo === "numero" ? "decimal" : campo.tipo === "url" ? "url" : undefined}
        value={valor}
        onChange={(evento) => alCambiar(evento.target.value)}
      />
    </div>
  );
}
