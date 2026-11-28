import { EnlaceMarca } from "./EnlaceMarca";

/** Cabecera mínima: logo y nombre. */
export function Cabecera() {
  return (
    <header className="relative z-40 flex h-[var(--alto-cabecera)] shrink-0 items-center border-b border-gris-200 bg-blanco px-3 sm:px-5">
      <EnlaceMarca />
    </header>
  );
}
