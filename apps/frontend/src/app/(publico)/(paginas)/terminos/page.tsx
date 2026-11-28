import type { Metadata } from "next";
import Link from "next/link";
import { PaginaTexto } from "@/components/sitio/PaginaTexto";
import { INSTITUTO, NOMBRE_COMPLETO } from "@/lib/config";

export const metadata: Metadata = {
  title: "Términos de uso",
  description: "Condiciones para consultar y citar el registro de farmacias de Santa Cruz de la Sierra.",
  alternates: { canonical: "/terminos" },
};

export default function PaginaTerminos() {
  return (
    <PaginaTexto
      titulo="Términos de uso"
      entrada="Al consultar este sitio aceptas estas condiciones sobre el alcance de los datos y la forma de usarlos."
      actualizado="28 de noviembre de 2026"
    >
      <h2>Qué es este sitio</h2>
      <p>
        «{NOMBRE_COMPLETO}» es un sitio informativo de un proyecto de investigación del{" "}
        {INSTITUTO}. La consulta es gratuita.
      </p>

      <h2>Alcance de los datos</h2>
      <ul>
        <li>
          Son observaciones de personas voluntarias, hechas en una fecha determinada. Pueden
          contener errores o haber quedado desactualizadas.
        </li>
        <li>
          La presencia de una farmacia en el mapa no constituye una denuncia, una sanción ni una
          afirmación de que venda medicamentos de contrabando o incumpla alguna norma.
        </li>
        <li>No es un registro oficial ni sustituye a la autoridad sanitaria competente.</li>
        <li>No es una recomendación médica ni sobre dónde comprar medicamentos.</li>
      </ul>

      <h2>Uso permitido</h2>
      <ul>
        <li>Puedes consultar el mapa y compartir enlaces a sus páginas.</li>
        <li>
          Si citas o reproduces información, indica la fuente y la fecha de consulta, y no
          presentes las observaciones como hechos verificados por una autoridad.
        </li>
        <li>
          No uses la información para acosar, señalar o acusar a personas o negocios.
        </li>
        <li>No realices extracciones automatizadas que afecten el funcionamiento del sitio.</li>
      </ul>

      <h2>Responsabilidad</h2>
      <p>
        La información se ofrece tal como está, sin garantía de que sea completa o exacta. Antes
        de tomar una decisión basada en ella, verifícala por tus propios medios o ante la
        autoridad competente.
      </p>

      <h2>Mapas y atribuciones</h2>
      <p>
        La cartografía pertenece a sus proveedores: colaboradores de OpenStreetMap, OpenMapTiles,
        OpenFreeMap, Esri, Maxar, Earthstar Geographics y, cuando se use, Google. Cada mapa
        muestra su atribución.
      </p>

      <h2>Correcciones</h2>
      <p>
        Para pedir la revisión de un dato, escribe al {INSTITUTO} indicando el código de la
        farmacia. El tratamiento de información se describe en la{" "}
        <Link href="/privacidad">política de privacidad</Link>.
      </p>

      <h2>Cambios</h2>
      <p>Estas condiciones pueden actualizarse. La versión vigente es la publicada aquí.</p>
    </PaginaTexto>
  );
}
