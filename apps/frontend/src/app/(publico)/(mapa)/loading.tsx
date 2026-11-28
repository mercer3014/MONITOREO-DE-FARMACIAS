import { Cargando, Esqueleto } from "@/components/ui/Esqueleto";

export default function CargandoMapaPagina() {
  return (
    <main id="contenido">
      <Cargando
        texto="Cargando el mapa de farmacias"
        className="flex h-dvh min-h-80 w-full flex-col md:flex-row"
      >
        <div className="flex h-12 shrink-0 items-center border-b border-gris-200 px-3 md:hidden">
          <Esqueleto className="h-8 w-44" />
        </div>
        <div className="hidden w-[22.5rem] shrink-0 flex-col gap-3 border-r border-gris-200 p-4 md:flex">
          <Esqueleto className="h-11 w-full" />
          <Esqueleto className="h-11 w-full" />
          <Esqueleto className="h-5 w-32" />
          {Array.from({ length: 6 }, (_, i) => (
            <Esqueleto key={i} className="h-14 w-full" />
          ))}
        </div>
        <div className="relative min-h-0 min-w-0 flex-1 bg-gris-100">
          <div className="absolute inset-x-2 top-2 md:hidden">
            <Esqueleto className="h-11 w-full" />
          </div>
          <p className="absolute inset-0 flex items-center justify-center text-sm text-gris-600">
            Cargando las farmacias…
          </p>
        </div>
      </Cargando>
    </main>
  );
}
