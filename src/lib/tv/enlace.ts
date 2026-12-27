/**
 * Enlace directo entre la tele (/tv) y el móvil que hace de ratón (/mando).
 * PeerJS solo los empareja; después los mensajes van de uno a otro cifrados.
 * El identificador de la sala es un secreto de 128 bits que solo viaja en el QR
 * (tras la #, así que tampoco llega al servidor).
 */
import type { PeerOptions } from "peerjs";

export type DeMovil =
  | { t: "mueve"; x: number; y: number }
  | { t: "rueda"; y: number }
  | { t: "abajo" | "arriba" | "clic" | "inicio" | "intro" | "p" }
  | { t: "texto"; valor: string }
  | { t: "opcion"; i: number };

export type DeTele =
  | { t: "p" | "cierra" | "sustituido" }
  | { t: "secreto"; secreto: string }
  | { t: "campo"; valor: string; tipo: string; nombre: string }
  | { t: "opciones"; nombre: string; lista: string[]; actual: number };

export const LATIDO_MS = 2500;
export const SIN_LATIDO_MS = 9000;

export const idPeer = (secreto: string) => `gamehub-tv-${secreto}`;

export function nuevoSecreto(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}

/**
 * Código corto para escribirlo a mano si el lector de QR falla. Solo sirve para que
 * la tele entregue el secreto: caduca a los pocos minutos y al conectar un móvil.
 */
const LETRAS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const LARGO_CODIGO = 6;
export const CADUCA_CODIGO_MS = 10 * 60 * 1000;
export const idCodigo = (codigo: string) => `gamehub-tv-c-${codigo}`;

export function nuevoCodigo(): string {
  let c = "";
  while (c.length < LARGO_CODIGO) {
    const b = crypto.getRandomValues(new Uint8Array(1))[0];
    // Se descartan los valores altos para que todas las letras salgan igual.
    if (b < 256 - (256 % LETRAS.length)) c += LETRAS[b % LETRAS.length];
  }
  return c;
}

export const limpiarCodigo = (s: string) =>
  s.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, LARGO_CODIGO);

export const esSecreto = (s: string) => /^[0-9a-f]{32}$/.test(s);

/** PeerServer propio opcional ("host:puerto"); si no, el público de PeerJS. */
export function opcionesPeer(): PeerOptions {
  const propio = process.env.NEXT_PUBLIC_PEER_SERVER;
  if (!propio) return {};
  const [host, puerto] = propio.split(":");
  return { host, port: Number(puerto) || 443, path: "/", secure: !puerto };
}

/** ¿El navegador es el de una tele? Orientativo: siempre queda /tv a mano. */
export function esTele(ua: string): boolean {
  if (/Tizen/i.test(ua) && /Mobile/i.test(ua) && !/TV/i.test(ua)) return false;
  return /SMART-?TV|Tizen|Web0S|webOS\.TV|NetCast|HbbTV|BRAVIA|\bAFT[A-Z0-9]+|GoogleTV|Android TV|CrKey|VIDAA|Viera|Roku|AppleTV|\bTV\b/i.test(
    ua,
  );
}

/** Ruta del juego party abierto en esta pestaña. */
export const RUTA_PARTY = "gamehub-party";

/** Marca de esta pestaña: el usuario ha salido del modo tele. */
export const SIN_TELE = "gamehub-sin-tele";
