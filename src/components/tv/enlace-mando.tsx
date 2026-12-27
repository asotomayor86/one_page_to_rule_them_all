"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { esTele } from "@/lib/tv/enlace";

/** Pie de la portada: abre el mando para manejar la tele desde el móvil. */
export function EnlaceMando() {
  // En la propia tele no pinta nada: el mando es para el otro aparato.
  const [enTele, setEnTele] = useState(false);
  useEffect(() => {
    setEnTele(window.top !== window.self || esTele(navigator.userAgent));
  }, []);
  if (enTele) return null;

  return (
    <Link href="/mando/" className="enlace-mando">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/mando.svg" alt="" width={60} height={60} />
      <span>Mando para la tele</span>
    </Link>
  );
}
