/**
 * «Estilo Google»: estilo MapLibre propio, libre y sin clave. Parte del estilo
 * vectorial «liberty» de OpenFreeMap y lo recolorea en el navegador para que se
 * parezca al mapa clásico de Google. No usa teselas, iconos ni imágenes de
 * Google (sus términos lo prohíben).
 *
 * Los anchos y colores de las calles salen de los ids reales del estilo
 * «liberty» (tunnel_*, road_*, bridge_*) y de los filtros `class` que ese
 * estilo ya declara: motorway, trunk, primary, secondary, tertiary, minor,
 * service, track, path y pedestrian. Las rampas sueltas (id `*_link`, sin
 * clase en el nombre) se colorean con un `match` sobre `class`.
 */
import type {
  ExpressionSpecification,
  LayerSpecification,
  Map as MapaMapLibre,
  StyleSpecification,
} from "maplibre-gl";

export const URL_ESTILO_ORIGEN = "https://tiles.openfreemap.org/styles/liberty";

export const PALETA_GOOGLE = {
  fondo: "#F5F5F5",
  manzana: "#EEEEEE",
  bordeEdificio: "#E2E2E2",
  calle: "#FFFFFF",
  bordeCalle: "#DADCE0",
  avenida: "#8EA4C8",
  bordeAvenida: "#7C93BA",
  agua: "#AADAFF",
  parque: "#C8E6C9",
  bordeParque: "#B5DAB7",
  pista: "#E8EAED",
  limite: "#C4C7CC",
  ferrocarril: "#C9CCD1",
  etiqueta: "#5F6368",
  halo: "#FFFFFF",
} as const;

/** Iconos propios de los puntos de interés: colores apagados, ninguno azul vivo. */
const ICONOS_POI = {
  "poi-suave-comida": "#D9915B",
  "poi-suave-comercio": "#9A83AE",
  "poi-suave-salud": "#C27C7C",
  "poi-suave-verde": "#6FA77C",
  "poi-suave-transporte": "#6B7C93",
  "poi-suave-otro": "#9AA0A6",
} as const;

/** Clases que el estilo liberty pinta de azul: anillos y radiales. */
const CLASE_PRINCIPAL = ["motorway", "trunk", "primary"];
const CLASE_SECUNDARIA = ["secondary", "tertiary"];

/**
 * Anchos de calzada por zoom. El borde es la capa `*_casing`, un poco más
 * ancha y dibujada debajo. Las locales valen 0 antes del zoom 14.
 */
const ANCHO_PRINCIPAL: ReadonlyArray<readonly [number, number]> = [
  [5, 0.5],
  [7, 1],
  [10, 1.6],
  [12, 2.4],
  [14, 4.5],
  [16, 8],
  [18, 14],
  [20, 20],
];
const ANCHO_PRINCIPAL_BORDE: ReadonlyArray<readonly [number, number]> = [
  [5, 1.1],
  [7, 1.8],
  [10, 2.6],
  [12, 3.6],
  [14, 6.2],
  [16, 10.5],
  [18, 17],
  [20, 24],
];
const ANCHO_SECUNDARIA: ReadonlyArray<readonly [number, number]> = [
  [8, 0.2],
  [11, 0.45],
  [13, 1],
  [15, 2.2],
  [17, 5],
  [19, 10],
  [20, 12],
];
const ANCHO_SECUNDARIA_BORDE: ReadonlyArray<readonly [number, number]> = [
  [8, 0.6],
  [11, 1],
  [13, 1.8],
  [15, 3.2],
  [17, 6.5],
  [19, 12],
  [20, 15],
];
const ANCHO_LOCAL: ReadonlyArray<readonly [number, number]> = [
  [13, 0],
  [14, 0.35],
  [16, 1.4],
  [18, 3.5],
  [20, 7],
];
const ANCHO_LOCAL_BORDE: ReadonlyArray<readonly [number, number]> = [
  [13, 0],
  [14, 0.7],
  [16, 2],
  [18, 4.4],
  [20, 8.5],
];
const ANCHO_SENDERO: ReadonlyArray<readonly [number, number]> = [
  [14, 0.4],
  [18, 1.6],
  [20, 3],
];
const ANCHO_SENDERO_BORDE: ReadonlyArray<readonly [number, number]> = [
  [14, 0.8],
  [18, 2.4],
  [20, 4.2],
];

type FamiliaVia = "principal" | "secundaria" | "local" | "sendero" | "ferrocarril" | "mixta";

/**
 * Familia según el id de liberty. El orden importa: `motorway_link` es
 * principal, y `secondary` no debe caer en `primary`.
 */
function familiaDe(id: string): FamiliaVia {
  if (id.includes("rail") || id.includes("transit")) return "ferrocarril";
  if (id.includes("path") || id.includes("pedestrian")) return "sendero";
  if (id.includes("motorway") || id.includes("trunk") || id.includes("primary")) return "principal";
  if (id.includes("secondary") || id.includes("tertiary")) return "secundaria";
  if (
    id.includes("service") ||
    id.includes("track") ||
    id.includes("minor") ||
    id.includes("street")
  ) {
    return "local";
  }
  return "mixta";
}

function interpolar(
  paradas: ReadonlyArray<readonly [number, number]>,
  factor: number,
): ExpressionSpecification {
  const valores = paradas.flatMap(([zoom, ancho]) => [zoom, Math.round(ancho * factor * 100) / 100]);
  return ["interpolate", ["exponential", 1.2], ["zoom"], ...valores] as ExpressionSpecification;
}

function colorPorClase(borde: boolean): ExpressionSpecification {
  const principal = borde ? PALETA_GOOGLE.bordeAvenida : PALETA_GOOGLE.avenida;
  const resto = borde ? PALETA_GOOGLE.bordeCalle : PALETA_GOOGLE.calle;
  return [
    "match",
    ["get", "class"],
    CLASE_PRINCIPAL,
    principal,
    resto,
  ] as ExpressionSpecification;
}

/** Ancho de una familia en un zoom dado, interpolando linealmente entre sus paradas. */
function anchoEn(paradas: ReadonlyArray<readonly [number, number]>, zoom: number): number {
  const [primera] = paradas;
  const ultima = paradas[paradas.length - 1];
  if (!primera || !ultima) return 0;
  if (zoom <= primera[0]) return primera[1];
  if (zoom >= ultima[0]) return ultima[1];
  for (let i = 1; i < paradas.length; i++) {
    const [z1, a1] = paradas[i - 1]!;
    const [z2, a2] = paradas[i]!;
    if (zoom <= z2) return a1 + ((a2 - a1) * (zoom - z1)) / (z2 - z1);
  }
  return ultima[1];
}

/**
 * MapLibre solo admite un `interpolate` por zoom en lo más externo de la expresión:
 * por eso el `match` por clase va DENTRO de cada parada y no al revés.
 */
function anchoPorClase(borde: boolean, factor: number): ExpressionSpecification {
  const principal = borde ? ANCHO_PRINCIPAL_BORDE : ANCHO_PRINCIPAL;
  const secundaria = borde ? ANCHO_SECUNDARIA_BORDE : ANCHO_SECUNDARIA;
  const local = borde ? ANCHO_LOCAL_BORDE : ANCHO_LOCAL;
  const zooms = [...new Set([...principal, ...secundaria, ...local].map(([z]) => z))].sort((a, b) => a - b);
  const r = (n: number) => Math.round(n * factor * 100) / 100;
  const paradas = zooms.flatMap((z) => [
    z,
    [
      "match",
      ["get", "class"],
      CLASE_PRINCIPAL,
      r(anchoEn(principal, z)),
      CLASE_SECUNDARIA,
      r(anchoEn(secundaria, z)),
      r(anchoEn(local, z)),
    ],
  ]);
  return ["interpolate", ["exponential", 1.2], ["zoom"], ...paradas] as ExpressionSpecification;
}

const ICONO_POR_CLASE: ExpressionSpecification = [
  "match",
  ["get", "class"],
  ["restaurant", "fast_food", "cafe", "bar", "beer", "bakery", "ice_cream"],
  "poi-suave-comida",
  ["shop", "grocery", "clothing_store", "alcohol_shop", "bank", "lodging", "fuel"],
  "poi-suave-comercio",
  ["hospital", "pharmacy", "doctors", "dentist", "veterinary"],
  "poi-suave-salud",
  ["park", "garden", "zoo", "stadium", "pitch", "golf", "campsite"],
  "poi-suave-verde",
  ["bus", "railway", "aerialway", "ferry_terminal"],
  "poi-suave-transporte",
  "poi-suave-otro",
];

const BARRIOS = ["suburb", "neighbourhood", "quarter"];

type Propiedades = Record<string, unknown>;

/** Copia de `origen` sin las claves indicadas y con los cambios aplicados. */
function ajustar(origen: object | undefined, cambios: Propiedades, quitar: string[] = []) {
  const copia: Propiedades = { ...(origen as Propiedades | undefined), ...cambios };
  for (const clave of quitar) delete copia[clave];
  return copia;
}

function origenDe(capa: LayerSpecification): string {
  return "source-layer" in capa ? (capa["source-layer"] ?? "") : "";
}

function colorRelleno(origen: string): string | ExpressionSpecification | null {
  switch (origen) {
    case "water":
      return PALETA_GOOGLE.agua;
    case "park":
      return PALETA_GOOGLE.parque;
    case "landcover":
      return [
        "match",
        ["get", "class"],
        ["wood", "grass", "wetland"],
        PALETA_GOOGLE.parque,
        PALETA_GOOGLE.fondo,
      ];
    case "landuse":
      return [
        "match",
        ["get", "class"],
        ["pitch", "playground", "cemetery", "stadium", "zoo", "theme_park"],
        PALETA_GOOGLE.parque,
        PALETA_GOOGLE.manzana,
      ];
    case "building":
      return PALETA_GOOGLE.manzana;
    case "aeroway":
      return PALETA_GOOGLE.pista;
    case "transportation":
      return PALETA_GOOGLE.calle;
    default:
      return null;
  }
}

function colorLinea(origen: string): string | null {
  switch (origen) {
    case "water":
    case "waterway":
      return PALETA_GOOGLE.agua;
    case "park":
      return PALETA_GOOGLE.bordeParque;
    case "building":
      return PALETA_GOOGLE.bordeEdificio;
    case "aeroway":
      return PALETA_GOOGLE.bordeCalle;
    case "boundary":
      return PALETA_GOOGLE.limite;
    default:
      return null;
  }
}

function aplicarLinea(
  capa: Extract<LayerSpecification, { type: "line" }>,
  color: string | ExpressionSpecification,
  ancho?: ExpressionSpecification,
  minzoom?: number,
): LayerSpecification {
  const quitar = ["line-pattern", "line-gradient"];
  const pintura: Propiedades = { "line-color": color };
  if (ancho) {
    pintura["line-width"] = ancho;
    quitar.push("line-gap-width");
  }
  const siguiente = {
    ...capa,
    paint: ajustar(capa.paint, pintura, quitar),
  } as LayerSpecification & { minzoom?: number };
  if (minzoom !== undefined) siguiente.minzoom = Math.max(siguiente.minzoom ?? 0, minzoom);
  return siguiente;
}

function pintarVia(capa: Extract<LayerSpecification, { type: "line" }>): LayerSpecification {
  const id = capa.id.toLowerCase();
  const familia = familiaDe(id);
  const borde = id.includes("casing");
  const factor = (id.includes("link") ? 0.6 : 1) * (id.includes("service") || id.includes("track") ? 0.8 : 1);

  if (familia === "ferrocarril") return aplicarLinea(capa, PALETA_GOOGLE.ferrocarril);
  if (familia === "sendero") {
    return aplicarLinea(
      capa,
      PALETA_GOOGLE.bordeCalle,
      interpolar(borde ? ANCHO_SENDERO_BORDE : ANCHO_SENDERO, 1),
      14,
    );
  }
  if (familia === "mixta") {
    return aplicarLinea(capa, colorPorClase(borde), anchoPorClase(borde, id.includes("link") ? 0.6 : 1));
  }

  const tabla =
    familia === "principal"
      ? borde
        ? ANCHO_PRINCIPAL_BORDE
        : ANCHO_PRINCIPAL
      : familia === "secundaria"
        ? borde
          ? ANCHO_SECUNDARIA_BORDE
          : ANCHO_SECUNDARIA
        : borde
          ? ANCHO_LOCAL_BORDE
          : ANCHO_LOCAL;
  const color =
    familia === "principal"
      ? borde
        ? PALETA_GOOGLE.bordeAvenida
        : PALETA_GOOGLE.avenida
      : borde
        ? PALETA_GOOGLE.bordeCalle
        : PALETA_GOOGLE.calle;

  return aplicarLinea(capa, color, interpolar(tabla, factor), familia === "local" ? 14 : undefined);
}

function pintarTexto(capa: Extract<LayerSpecification, { type: "symbol" }>): LayerSpecification {
  const origen = origenDe(capa);
  const disposicion: Propiedades = {};
  const quitarPintura = ["text-halo-blur"];

  if (origen === "place") {
    // Nombres de barrio en mayúsculas espaciadas; ciudades y pueblos, sin cambios.
    disposicion["text-transform"] = ["match", ["get", "class"], BARRIOS, "uppercase", "none"];
    disposicion["text-letter-spacing"] = ["match", ["get", "class"], BARRIOS, 0.12, 0];
  }
  if (origen === "poi") {
    disposicion["icon-image"] = ICONO_POR_CLASE;
    disposicion["icon-size"] = 1;
    quitarPintura.push("icon-color", "icon-opacity");
  }

  return {
    ...capa,
    layout: ajustar(capa.layout, disposicion),
    paint: ajustar(
      capa.paint,
      {
        "text-color": PALETA_GOOGLE.etiqueta,
        "text-halo-color": PALETA_GOOGLE.halo,
        "text-halo-width": 1.5,
      },
      quitarPintura,
    ),
  } as LayerSpecification;
}

/** Devuelve la capa recoloreada, o `null` si este estilo no la muestra. */
function recolorearCapa(capa: LayerSpecification): LayerSpecification | null {
  switch (capa.type) {
    case "background":
      return { ...capa, paint: { "background-color": PALETA_GOOGLE.fondo } };
    // El relieve sombreado y los edificios en volumen no existen en el mapa clásico.
    case "raster":
    case "fill-extrusion":
      return null;
    case "fill": {
      const origen = origenDe(capa);
      const color = colorRelleno(origen);
      if (!color) return capa;
      const edificio = origen === "building";
      const contorno: Propiedades = edificio
        ? { "fill-outline-color": PALETA_GOOGLE.bordeEdificio }
        : {};
      const pintada = {
        ...capa,
        paint: ajustar(capa.paint, { "fill-color": color, ...contorno }, ["fill-pattern"]),
      } as LayerSpecification & { maxzoom?: number };
      // Sin la capa en volumen, los edificios planos deben seguir visibles al acercar.
      if (edificio) delete pintada.maxzoom;
      return pintada;
    }
    case "line": {
      const origen = origenDe(capa);
      if (origen === "transportation") return pintarVia(capa);
      const color = colorLinea(origen);
      if (!color) return capa;
      return {
        ...capa,
        paint: ajustar(capa.paint, { "line-color": color }, ["line-pattern", "line-gradient"]),
      } as LayerSpecification;
    }
    case "symbol":
      return capa.layout?.["text-field"] ? pintarTexto(capa) : capa;
    default:
      return capa;
  }
}

/** Transforma el estilo de origen sin modificar el objeto recibido. */
export function recolorearEstiloGoogle(origen: StyleSpecification): StyleSpecification {
  return {
    ...origen,
    name: "Estilo Google (propio)",
    layers: origen.layers.flatMap((capa) => recolorearCapa(capa) ?? []),
  };
}

let enCurso: Promise<StyleSpecification> | null = null;

/** Descarga el estilo de origen una sola vez y lo recolorea. Si falla, se puede reintentar. */
export function cargarEstiloGoogle(): Promise<StyleSpecification> {
  enCurso ??= fetch(URL_ESTILO_ORIGEN)
    .then((respuesta) => {
      if (!respuesta.ok) throw new Error(`El estilo de origen respondió ${respuesta.status}`);
      return respuesta.json() as Promise<StyleSpecification>;
    })
    .then(recolorearEstiloGoogle)
    .catch((error: unknown) => {
      enCurso = null;
      throw error;
    });
  return enCurso;
}

/** Círculo de color con centro blanco, para distinguirlo de los puntos de farmacias. */
function dibujarIcono(color: string): ImageData | null {
  const lado = 32; // 16 px a doble densidad
  const lienzo = document.createElement("canvas");
  lienzo.width = lado;
  lienzo.height = lado;
  const contexto = lienzo.getContext("2d");
  if (!contexto) return null;

  contexto.beginPath();
  contexto.arc(lado / 2, lado / 2, 12, 0, Math.PI * 2);
  contexto.fillStyle = color;
  contexto.fill();
  contexto.lineWidth = 3;
  contexto.strokeStyle = "#ffffff";
  contexto.stroke();
  contexto.beginPath();
  contexto.arc(lado / 2, lado / 2, 3.5, 0, Math.PI * 2);
  contexto.fillStyle = "#ffffff";
  contexto.fill();

  return contexto.getImageData(0, 0, lado, lado);
}

/** Registra los iconos propios. Se puede llamar muchas veces: solo añade los que faltan. */
export function agregarIconosGoogle(mapa: MapaMapLibre): void {
  for (const [id, color] of Object.entries(ICONOS_POI)) {
    if (mapa.hasImage(id)) continue;
    const imagen = dibujarIcono(color);
    if (imagen) mapa.addImage(id, imagen, { pixelRatio: 2 });
  }
}
