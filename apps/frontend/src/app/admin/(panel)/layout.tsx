import { Suspense, type ReactNode } from "react";
import { MarcoAdmin } from "@/components/admin/MarcoAdmin";
import { Esqueleto } from "@/components/ui/Esqueleto";
import { ProveedorSesion } from "@/hooks/admin/useSesion";

export default function LayoutPanel({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<Esqueleto className="m-6 h-12" />}>
      <ProveedorSesion>
        <MarcoAdmin>{children}</MarcoAdmin>
      </ProveedorSesion>
    </Suspense>
  );
}