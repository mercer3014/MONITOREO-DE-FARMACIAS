import type { Metadata } from "next";
import Link from "next/link";
import { CLAVE_GOOGLE } from "@/components/mapa/bases";
import { PaginaTexto } from "@/components/sitio/PaginaTexto";
import { INSTITUTO } from "@/lib/config";

export const metadata: Metadata = {
  title: "Privacidad",
  description: "Qué datos publica el sitio, qué datos de quienes lo visitan se tratan y quién los recibe.",
  alternates: { canonical: "/privacidad" },
};

export default function PaginaPrivacidad() {
  return (
    <PaginaTexto
      titulo="Privacidad"
      entrada="Qué publica este sitio, qué ocurre con tu información cuando lo visitas y qué servicios externos intervienen."
      actualizado="28 de noviembre de 2026"
    >
      <h2>Responsable</h2>
      <p>El sitio forma parte de un proyecto del {INSTITUTO}.</p>

      <h2>Datos de las farmacias</h2>
      <p>
        De cada farmacia se publica: un código, el nombre y la dirección cuando se anotaron, las
        coordenadas, las características observadas, el nivel de riesgo cuando exista y la fecha
        de actualización del registro.
      </p>
      <p>
        No se publican los nombres, los teléfonos ni los mensajes de las personas voluntarias que
        enviaron los reportes.
      </p>

      <h2>Datos de quienes visitan el sitio</h2>
      <ul>
        <li>No hace falta crear una cuenta ni entregar datos personales para consultarlo.</li>
        <li>El sitio público no usa cookies de seguimiento ni herramientas de analítica.</li>
        <li>
          El mapa base que eliges, y si dejas el panel lateral abierto y con qué ancho, se
          guardan en tu propio navegador. Puedes borrarlo limpiando los datos del sitio.
        </li>
        <li>
          Las tipografías se sirven desde el mismo sitio, sin consultas a terceros al cargarlas.
        </li>
      </ul>

      <h2>Tu ubicación</h2>
      <p>
        Solo se pide cuando pulsas «Mi ubicación» y tienes que autorizarlo. Se usa en tu
        navegador para centrar el mapa y no se envía a los servidores del proyecto. Al centrar el
        mapa, el navegador solicita las imágenes de esa zona al proveedor del mapa, que por ello
        puede inferir qué área estás mirando.
      </p>

      <h2>Servicios de terceros</h2>
      <p>
        Para mostrar el sitio, tu navegador se conecta con estos servicios, que reciben datos
        técnicos como tu dirección IP y aplican sus propias políticas:
      </p>
      <ul>
        <li>
          OpenFreeMap, para los mapas «Claro», «Estilo Google» y «Calles». «Estilo Google» es un
          diseño propio y no se conecta con Google.
        </li>
        <li>Esri, para la vista «Satélite».</li>
        {CLAVE_GOOGLE ? <li>Google Maps, solo si eliges ese mapa base.</li> : null}
        <li>
          El proveedor de alojamiento del sitio, que puede conservar registros técnicos de las
          visitas.
        </li>
      </ul>
      <p>
        Los botones «Cómo llegar» y «Abrir en Google Maps» te llevan a Google con las coordenadas
        de la farmacia. A partir de ahí rige la política de privacidad de Google.
      </p>

      <h2>Panel de administración</h2>
      <p>
        El equipo del proyecto cuenta con un acceso restringido para administrar los datos. Ese
        acceso usa cookies de sesión que no se instalan a quienes solo consultan el mapa.
      </p>

      <h2>Correcciones y retiro de datos</h2>
      <p>
        Si eres responsable de una farmacia o una persona afectada y consideras que un dato es
        incorrecto o expone información personal, puedes pedir su revisión al {INSTITUTO}.
        Indica el código de la farmacia, que figura en su ficha.
      </p>

      <h2>Cambios en esta política</h2>
      <p>
        Cualquier cambio se publicará en esta página con su fecha. Consulta también los{" "}
        <Link href="/terminos">términos de uso</Link>.
      </p>
    </PaginaTexto>
  );
}
