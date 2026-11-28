import { Cargando, Esqueleto } from "@/components/ui/Esqueleto";

export default function CargandoFicha() {
  return (
    <Cargando
      texto="Cargando la ficha de la farmacia"
      className="mx-auto grid max-w-pagina gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-12"
    >
      <div className="flex flex-col gap-4">
        <Esqueleto className="h-12 w-3/4" />
        <Esqueleto className="h-5 w-32" />
        <Esqueleto className="h-11 w-full" />
        <Esqueleto className="h-48 w-full" />
      </div>
      <Esqueleto className="h-[22rem] w-full lg:h-[32rem]" />
    </Cargando>
  );
}
