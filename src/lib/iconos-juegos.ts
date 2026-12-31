import type { Game } from "@/db";

/**
 * Icono y modos de juego de cada juego en la portada. El catálogo (tabla games)
 * no guarda los modos, así que se reconocen aquí por el slug o la URL. Un juego
 * que no esté en la lista se abre por sala, con su emoji como icono.
 *
 *  - solo: se juega en solitario; el icono abre el juego.
 *  - bot:  dirección para jugar contra la IA.
 *  - sala: se juega contra otras personas; hay que crear una sala.
 *
 * Los juegos party (campo del catálogo) no usan estos modos: se abren en la tele.
 */
type Ficha = {
  patron: RegExp;
  imagen: string;
  solo?: boolean;
  bot?: string;
  sala?: boolean;
  extra?: { texto: string; url: string };
};

const FICHAS: Ficha[] = [
  {
    patron: /ajedrez|chess/i,
    imagen: "ajedrez",
    bot: "/ajedrez/bot",
    sala: true,
    extra: { texto: "📋 Mis partidas y análisis", url: "/ajedrez/partidas" },
  },
  { patron: /cronos/i, imagen: "cronos", bot: "/cronos/?bot=1", sala: true },
  { patron: /travelcraft/i, imagen: "travelcraft", solo: true },
  { patron: /marvel/i, imagen: "marveltrivia", solo: true },
  { patron: /hangman|ahorcado/i, imagen: "ahorcado", sala: true },
  { patron: /assemble/i, imagen: "assemble", sala: true },
  { patron: /monopoly/i, imagen: "monopoly", sala: true },
  { patron: /murcia/i, imagen: "murciakingdom", sala: true },
  { patron: /polysotopia/i, imagen: "polysotopia", sala: true },
  { patron: /bolos/i, imagen: "bolos" },
  { patron: /bingo/i, imagen: "bingo" },
  { patron: /bomba/i, imagen: "bomba" },
  { patron: /minigolf/i, imagen: "minigolf" },
];

export type JuegoPortada = {
  id: string;
  name: string;
  icon: string | null;
  url: string;
  maxPlayers: number | null;
  tracksWinLoss: boolean;
  imagen: string | null;
  solo: boolean;
  bot: string | null;
  sala: boolean;
  extra: { texto: string; url: string } | null;
  /** Se juega en la tele, con jugadores sin cuenta y sin guardar resultados. */
  party: boolean;
  /** No activado: solo lo ven los administradores, en color cobre. */
  prueba: boolean;
};

export function juegoPortada(j: Game, prueba = false): JuegoPortada {
  const f = FICHAS.find((x) => x.patron.test(`${j.slug} ${j.url}`));
  const solo = !j.party && (f ? !!f.solo : j.maxPlayers === 1);
  return {
    id: j.id,
    name: j.name,
    icon: j.icon,
    url: j.url,
    maxPlayers: j.maxPlayers,
    tracksWinLoss: j.tracksWinLoss,
    imagen: f ? `/juegos/${f.imagen}.svg` : null,
    solo,
    bot: (!j.party && f?.bot) || null,
    sala: !j.party && (f ? !!f.sala : !solo),
    extra: f?.extra ?? null,
    party: j.party,
    prueba,
  };
}
