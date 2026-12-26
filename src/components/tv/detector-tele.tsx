"use client";

import { useEffect } from "react";
import { esTele, SIN_TELE } from "@/lib/tv/enlace";

/** Si el hub se abre en el navegador de una tele, pasa a la pantalla con el QR. */
export function DetectorTele() {
  useEffect(() => {
    if (window.top !== window.self || /^\/(tv|mando)\b/.test(location.pathname)) return;
    let salio = false;
    try {
      salio = !!sessionStorage.getItem(SIN_TELE);
    } catch {
      // Sin almacenamiento no hay marca de salida.
    }
    if (!salio && esTele(navigator.userAgent)) location.replace("/tv/");
  }, []);
  return null;
}
