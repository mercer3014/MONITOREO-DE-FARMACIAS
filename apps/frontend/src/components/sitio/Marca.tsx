/**
 * Isotipo: los anillos de la ciudad y un punto relevado. No se usa ninguna cruz
 * (la cruz roja es un emblema protegido).
 */
export function Isotipo({ tamano = 36 }: { tamano?: number }) {
  return (
    <svg width={tamano} height={tamano} viewBox="0 0 36 36" aria-hidden="true" className="shrink-0">
      <rect width="36" height="36" rx="7" fill="#0b1f3a" />
      <circle cx="18" cy="18" r="5" fill="none" stroke="#ffffff" strokeWidth="1.6" />
      <circle cx="18" cy="18" r="11" fill="none" stroke="#ffffff" strokeWidth="1.6" />
      <circle cx="25.8" cy="25.8" r="4.4" fill="#b3121f" stroke="#ffffff" strokeWidth="1.6" />
    </svg>
  );
}
