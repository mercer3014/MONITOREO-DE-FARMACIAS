import { MapPinArea } from "@phosphor-icons/react/dist/ssr";
import { EnlaceBoton } from "@/components/ui/Boton";
import { EstadoVacio } from "@/components/ui/EstadoVacio";

export default function FarmaciaNoEncontrada() {
  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <EstadoVacio
        nivelTitulo="h1"
        icono={<MapPinArea size={48} />}
        titulo="No hay ninguna farmacia con ese código"
        accion={<EnlaceBoton href="/">Buscar en el mapa</EnlaceBoton>}
      >
        Revisa que el código esté completo, por ejemplo F-012. También puede que el registro se
        haya retirado del mapa.
      </EstadoVacio>
    </div>
  );
}
