# Sistema de diseño — Monitoreo de Farmacias

Fuente de verdad: `apps/frontend/src/app/globals.css` (tokens) y
`apps/frontend/src/components/ui/` (componentes). Este documento explica cómo usarlos.
El panel de administración debe reutilizarlos y no definir colores ni controles propios.

## Idea

El sitio es el cuaderno de campo de un relevamiento urbano: azul marino como tinta, rojo
para las acciones, blanco y grises azulados de fondo. La portada es el propio mapa: las
farmacias reales en azul claro sobre la ciudad. El isotipo (círculos concéntricos y un
punto) es un guiño a los anillos de Santa Cruz. El resto se mantiene sobrio.

## Color

La paleta por defecto de Tailwind está desactivada (`--color-*: initial`): `bg-red-500`
o `text-zinc-600` no existen. Solo hay estos colores.

| Token | Hex | Uso |
| --- | --- | --- |
| `blanco` | `#ffffff` | Fondo principal |
| `punto` | `#2f8fe8` | Marcadores y grupos del mapa sin nivel de riesgo (`COLOR_NEUTRO`) |
| `marino-950` | `#07152a` | Contorno de la marca de selección y anillo tenue de los puntos |
| `marino-900` | `#0b1f3a` | Texto y superficies oscuras |
| `marino-800` | `#142c4d` | Hover sobre fondo marino, texto destacado |
| `marino-700` | `#223d63` | Esqueletos y líneas sobre marino |
| `marino-600` | `#365176` | Bordes sobre marino |
| `rojo-600` | `#b3121f` | Acción primaria, enlaces, foco (color de marca) |
| `rojo-700` / `rojo-800` | `#971020` / `#7f0b15` | Hover y pulsado |
| `rojo-100` / `rojo-050` | `#f6e1e3` / `#fbf0f1` | Fondo de avisos |
| `gris-050` | `#f6f8fb` | Bandas de sección |
| `gris-100` / `gris-200` | `#edf1f6` / `#dde3ec` | Fondos suaves, separadores |
| `gris-300` | `#c3ccda` | Líneas decorativas, asas |
| `gris-400` | `#7e8ba2` | Borde de campos, botones y selectores (3,4:1 sobre blanco) |
| `gris-500` | `#64728a` | Iconos y texto de ejemplo en campos |
| `gris-600` / `gris-700` | `#4a5870` / `#36425a` | Texto secundario |
| `riesgo-rojo` | `#c1121f` | Solo nivel de riesgo alto |
| `riesgo-amarillo` | `#e0a100` | Solo nivel de riesgo medio |
| `riesgo-verde` | `#2d6a4f` | Solo nivel de riesgo bajo |

Reglas de color:

- Un punto del mapa sin nivel de riesgo va en `punto` (azul claro) con borde blanco, nunca
  en rojo. Los grupos usan el mismo azul y crecen con la cantidad (menos de 10, 10, 50 y 100
  o más). El número va en blanco, negrita y 19 px: con menos tamaño no alcanza el contraste.
- `punto` es solo del mapa: no usarlo para texto ni para acciones.
- Los colores de riesgo siguen reservados para cuando haya clasificación; no se usan como
  decoración y siempre llevan el nombre al lado.
- «Sí» es relleno marino, «No» es contorno marino y «Sin dato» es trama
  (`.trama-sin-dato`) o borde discontinuo. Se distinguen sin depender del color.
- El texto secundario es `gris-600` o más oscuro. No usar `gris-400` para texto sobre blanco.
- Sobre fondo marino, añadir la clase `sobre-marino` para que el foco sea blanco.
- No usar la cruz roja: es un emblema protegido.

## Tipografía

| Rol | Familia | Clase |
| --- | --- | --- |
| Titulares | Big Shoulders (condensada, eje de tamaño óptico) | `font-titular` (automática en `h1`–`h3`) |
| Texto e interfaz | Atkinson Hyperlegible Next | `font-texto` (por defecto) |

Escala: `text-xs` (13 px), `text-sm` (14,5 px), `text-base` (16,5 px), `text-lg` (19 px),
`text-titulo-3` (26 px), `text-titulo-2` (32–48 px), `text-titulo-1` (44–88 px).

- Titulares en 700 u 800, en minúsculas normales. Sin etiquetas en mayúsculas ni antetítulos.
- Cifras alineadas con `tabular-nums`. No hay tipografía monoespaciada.
- Líneas de lectura de menos de 70 caracteres (`max-w-lectura` o `max-w-[60ch]`).

## Forma, sombra y movimiento

| Token | Valor | Uso |
| --- | --- | --- |
| `rounded-control` | 6 px | Botones, campos, insignias |
| `rounded-superficie` | 10 px | Tarjetas y paneles flotantes |
| `rounded-hoja` | 18 px | Diálogos y hoja inferior |
| `rounded-pleno` | 999 px | Marcas circulares |
| `shadow-flotante` | — | Solo lo que flota sobre el mapa o la página |
| `shadow-hoja` | — | Hoja inferior |

Duraciones: 140, 240 y 420 ms (`--duracion-rapida`, `--duracion-media`, `--duracion-lenta`).
En JavaScript usar `DURACION` y `CURVA_SALIDA` de `src/lib/movimiento.ts`.

- El movimiento responde a una acción (abrir, cambiar de panel) o es la entrada única de
  una pantalla. Nada de apariciones al desplazar.
- Toda animación con `motion` consulta `useReducedMotion()` y usa duración 0 si procede.
  No cambiar el estado `initial` según esa preferencia en componentes renderizados en el
  servidor: provoca errores de hidratación.

## Componentes (`src/components/ui/`)

Se pueden importar desde `@/components/ui`. En componentes de servidor es preferible
importar el archivo concreto.

| Componente | Para qué | Propiedades principales |
| --- | --- | --- |
| `Boton`, `EnlaceBoton`, `EnlaceExterno`, `clasesBoton` | Acciones y navegación | `variante`: `primario`, `secundario`, `fantasma`, `claro`. `tamano`: `normal`, `grande`, `icono` |
| `Campo` | Entrada de texto con etiqueta, ayuda y error | `etiqueta` (obligatoria), `ocultarEtiqueta`, `ayuda`, `error`, `icono`, `accion` |
| `GrupoOpciones` | Una opción entre pocas (radios nativos) | `leyenda`, `opciones`, `valor`, `alCambiar`, `columnas` |
| `Insignia` | Estado corto | `tono`: `si`, `no`, `sinDato`, `neutro`, `aviso` |
| `Tarjeta` | Superficie con borde, sin sombra | `tono`: `claro`, `suave`, `marino` |
| `Dialogo` | Ventana modal sobre `<dialog>` | `abierto`, `alCerrar`, `titulo`, `pie` |
| `HojaInferior` | Hoja deslizable no modal para móvil; montarla dentro de `AnimatePresence` | `etiqueta`, `alCerrar`, `alturaInicial`, `alturaAmpliada`, `titulo`, `minimizada`, `alCambiarMinimizada`, `pie` |
| `Pestanas` | Pestañas accesibles | `nombre`, `pestanas`, `activa`, `alCambiar` |
| `Esqueleto`, `Cargando` | Estados de carga | `oscuro`; `texto` para lectores de pantalla |
| `EstadoVacio` | Sin resultados, errores, no encontrado | `titulo`, `accion`, `icono`, `nivelTitulo` |

`Tarjeta` está disponible para el panel; las páginas públicas prefieren filas con
separadores. Para el panel: tablas y listas densas antes que rejillas de tarjetas.

## Cabecera, panel y hoja inferior

- La cabecera es solo logo y nombre (`EnlaceMarca`). En el mapa no hay barra aparte en
  pantallas anchas: va arriba del panel. En móvil es una franja de 48 px.
- Panel lateral (`md` en adelante): se oculta y se muestra; ancho de 280 a 560 px arrastrando
  el borde o con las flechas sobre el tirador (`role="separator"`; Mayús avanza más, Inicio y
  Fin van a los extremos). Siempre deja 320 px de mapa, así que a 768 px llega hasta 448.
  Estado y ancho se recuerdan en `localStorage`. Al terminar se llama a `redimensionar()`.
- En móvil, la hoja inferior se minimiza a su fila de título.
- Los enlaces a privacidad y términos (`EnlacesLegales`) van al pie del panel y de la hoja.

## Mapas base

Orden del selector (botón «Mapa», con miniaturas y nombre): Claro (por defecto), Estilo
Google, Satélite, Calles; Google Maps solo con `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`. La elección
se recuerda en `localStorage`.

«Estilo Google» (`components/mapa/estilos/estilo-google.ts`) recolorea en el navegador el
estilo `liberty` de OpenFreeMap. No usa teselas, iconos ni imágenes de Google. Sus colores
son cartografía y no forman parte de la paleta de la interfaz.

Cada cambio de mapa recarga el estilo completo; la fuente y las capas de farmacias se vuelven
a añadir cuando el estilo nuevo termina de cargar.

## Accesibilidad y diseño adaptable

- Objetivos táctiles de 44 px como mínimo (`min-h-11`, `size-11`).
- Foco visible en todo control; no quitar el contorno sin reemplazarlo.
- Campos con texto de 16 px o más, para que iOS no amplíe la página.
- Pantalla completa con `dvh`. El mapa usa `h-dvh`; las páginas de lectura tienen una
  cabecera de `var(--alto-cabecera)`.
- Verificar en 360, 390, 768, 1024, 1280 y 1920 px.
- Cortes usados: `md` (768 px) pasa de hoja inferior a panel lateral; `lg` (1024 px) fija la
  leyenda sobre el mapa y las columnas de las páginas.

## Textos

Español, frases directas, en voz activa. Los errores dicen qué pasó y qué hacer. El botón
y su confirmación usan el mismo verbo. Sin emojis ni signos decorativos.

## Prohibido

Degradados llamativos, emojis, arcoíris, tres tarjetas de funciones en fila, sombras en
todo, glassmorphism, rejillas «bento», violeta con negro, pasteles, crema o beige,
testimonios inventados, las fuentes Inter, Geist y Space Grotesk, y la muletilla retórica
«no es X, es Y».
