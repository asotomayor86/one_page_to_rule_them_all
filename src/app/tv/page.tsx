import type { Metadata } from "next";
import { PantallaTele } from "@/components/tv/pantalla-tele";

// Pública a propósito: así el móvil sirve también para iniciar sesión en la tele.
// No enseña nada por sí misma: el hub va dentro, con su propio control de acceso.
export const metadata: Metadata = { title: "GameHub en la tele" };

export default function TvPage() {
  return <PantallaTele />;
}
