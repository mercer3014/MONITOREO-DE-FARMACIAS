import type { ReactNode } from "react";

/** Marco de las páginas de lectura (privacidad, términos). */
export function PaginaTexto({
  titulo,
  entrada,
  actualizado,
  children,
}: {
  titulo: string;
  entrada: ReactNode;
  actualizado?: string;
  children: ReactNode;
}) {
  return (
    <article>
      <header className="border-b border-gris-200 bg-gris-050">
        <div className="mx-auto max-w-pagina px-4 py-10 sm:px-6 lg:py-14">
          <h1 className="max-w-[18ch] text-titulo-1 font-extrabold">{titulo}</h1>
          <p className="mt-4 max-w-[60ch] text-lg">{entrada}</p>
          {actualizado ? (
            <p className="mt-3 text-sm text-gris-600">Última actualización: {actualizado}.</p>
          ) : null}
        </div>
      </header>
      <div className="mx-auto max-w-pagina px-4 py-8 sm:px-6 lg:py-12">
        <div className="prosa">{children}</div>
      </div>
    </article>
  );
}
