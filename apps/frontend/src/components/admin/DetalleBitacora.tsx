import { fechaCorta, fechaHora } from "@/lib/formato";
import { esRegistro, sinSecretos } from "@/lib/bitacora";

const CLAVES: Record<string, string> = {
  codigo: "Código",
  nombre: "Nombre",
  correo: "Correo",
  rol: "Rol",
  rolId: "Rol",
  activo: "Activo",
  etiqueta: "Etiqueta",
  tipo: "Tipo",
  visiblePublico: "Visible en el sitio público",
  orden: "Orden",
  ayuda: "Texto de ayuda",
  opciones: "Opciones",
  descripcion: "Descripción",
  permisos: "Permisos",
  estado: "Estado",
  direccion: "Dirección",
  campos: "Campos adicionales",
  caracteristicas: "Características",
  antes: "Antes",
  despues: "Después",
};

export function DetalleBitacora({ datos }: { datos: unknown }) {
  const limpio = sinSecretos(datos);
  if (vacio(limpio)) {
    return <p className="text-sm text-gris-600">No hay detalle para mostrar.</p>;
  }
  return <Vista valor={limpio} />;
}

function Vista({ valor }: { valor: unknown }) {
  if (esCambio(valor)) {
    return (
      <p className="text-sm">
        <span className="text-gris-600">Antes: </span>
        {textoPlano(valor.antes)}
        <span className="text-gris-600"> · Después: </span>
        {textoPlano(valor.despues)}
      </p>
    );
  }
  if (esRegistro(valor) && ("antes" in valor || "despues" in valor)) {
    const { antes, despues, ...resto } = valor;
    return (
      <div className="flex flex-col gap-4">
        <div className="grid gap-4 md:grid-cols-2">
          <Bloque titulo="Antes" valor={antes} />
          <Bloque titulo="Después" valor={despues} />
        </div>
        {Object.keys(resto).length > 0 ? <ListaPares valor={resto} /> : null}
      </div>
    );
  }
  if (esRegistro(valor) && Object.values(valor).length > 0 && Object.values(valor).every(esCambio)) {
    return (
      <dl className="flex flex-col gap-3">
        {Object.entries(valor).map(([clave, cambio]) => (
          <div key={clave}>
            <dt className="text-sm font-semibold">{etiqueta(clave)}</dt>
            <dd className="mt-0.5 text-sm">
              Antes: {textoPlano(esRegistro(cambio) ? cambio.antes : null)}
              {" · "}
              Después: {textoPlano(esRegistro(cambio) ? cambio.despues : null)}
            </dd>
          </div>
        ))}
      </dl>
    );
  }
  if (esRegistro(valor)) return <ListaPares valor={valor} />;
  if (Array.isArray(valor)) {
    return (
      <ul className="flex flex-col gap-2">
        {valor.map((item, indice) => (
          <li key={indice} className="text-sm">
            {item != null && typeof item === "object" ? <Vista valor={item} /> : textoPlano(item)}
          </li>
        ))}
      </ul>
    );
  }
  return <p className="text-sm">{textoPlano(valor)}</p>;
}

function Bloque({ titulo, valor }: { titulo: string; valor: unknown }) {
  return (
    <div className="rounded-control bg-gris-050 px-3 py-2">
      <p className="text-sm font-semibold">{titulo}</p>
      <div className="mt-1">{vacio(valor) ? <p className="text-sm text-gris-600">Sin dato</p> : <Vista valor={valor} />}</div>
    </div>
  );
}

function ListaPares({ valor }: { valor: Record<string, unknown> }) {
  const entradas = Object.entries(valor);
  if (entradas.length === 0) return <p className="text-sm text-gris-600">Sin dato</p>;
  return (
    <dl className="flex flex-col">
      {entradas.map(([clave, item]) => (
        <div key={clave} className="border-b border-gris-200 py-2">
          <dt className="text-xs font-semibold text-gris-600">{etiqueta(clave)}</dt>
          <dd className="mt-0.5 text-sm break-words whitespace-pre-wrap">
            {item != null && typeof item === "object" ? <Vista valor={item} /> : textoPlano(item)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function etiqueta(clave: string): string {
  if (CLAVES[clave]) return CLAVES[clave];
  const texto = clave.replace(/[._]/g, " ").trim();
  return texto.charAt(0).toLocaleUpperCase("es") + texto.slice(1);
}

function textoPlano(valor: unknown): string {
  if (valor == null || valor === "") return "Sin dato";
  if (typeof valor === "boolean") return valor ? "Sí" : "No";
  if (typeof valor === "number") return String(valor);
  if (typeof valor === "string") {
    if (/^\d{4}-\d{2}-\d{2}T/.test(valor)) return fechaHora(valor);
    if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) return fechaCorta(valor);
    return valor;
  }
  return "Sin dato";
}

function esCambio(valor: unknown): valor is { antes?: unknown; despues?: unknown } {
  if (!esRegistro(valor)) return false;
  const claves = Object.keys(valor);
  return claves.length > 0 && claves.every((clave) => clave === "antes" || clave === "despues");
}

function vacio(valor: unknown): boolean {
  if (valor == null || valor === "") return true;
  if (Array.isArray(valor)) return valor.length === 0;
  if (esRegistro(valor)) return Object.keys(valor).length === 0;
  return false;
}
