import type { Metadata } from "next";
import { MandoTele } from "@/components/tv/mando-tele";

export const metadata: Metadata = { title: "Mando de la tele" };

export default function MandoPage() {
  return <MandoTele />;
}
