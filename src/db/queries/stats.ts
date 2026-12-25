import "server-only";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import {
  db,
  games,
  matchParticipants,
  matches,
  profiles,
  type MatchKind,
} from "@/db";
import { PREFIJO_BOT } from "@/lib/bots";

/**
 * Sin bots se descarta la partida entera en la que haya jugado uno, no solo su
 * fila: una victoria contra un bot tampoco cuenta.
 */
function filtroBots(conBots: boolean) {
  return conBots
    ? undefined
    : sql`not exists (
        select 1 from ${matchParticipants} as mp
        where mp.match_id = ${matches.id} and mp.user_id like ${`${PREFIJO_BOT}%`}
      )`;
}

export type FilaRanking = {
  userId: string;
  nombre: string;
  jugadas: number;
  victorias: number;
  derrotas: number;
  empates: number;
  porcentajeVictoria: number; // 0..100
  // Suma de `score` por juego (id del juego → puntos), solo de los juegos de
  // puntuación (tracksWinLoss = false: Marvel Trivia, TravelCraft...), donde lo
  // relevante es sumar puntos, no victorias/derrotas. No se mezclan entre sí.
  puntos: Record<string, number>;
};

/**
 * Ranking de jugadores. Si se pasa `gameId`, es el ranking de ese juego; si no,
 * es el global (todos los juegos). Por defecto cuenta solo partidas `ranked`.
 */
export async function ranking(
  gameId?: string,
  kind: MatchKind = "ranked",
  conBots = false,
): Promise<FilaRanking[]> {
  const filas = await db
    .select({
      userId: profiles.id,
      displayName: profiles.displayName,
      nickname: profiles.nickname,
      // "filter (where games.tracks_win_loss)" además del resultado: los
      // juegos de puntuación (Marvel Trivia) no cuentan aquí, solo en puntos.
      jugadas: sql<number>`count(*) filter (where ${games.tracksWinLoss})`,
      victorias: sql<number>`count(*) filter (where ${games.tracksWinLoss} and ${matchParticipants.result} = 'win')`,
      derrotas: sql<number>`count(*) filter (where ${games.tracksWinLoss} and ${matchParticipants.result} = 'loss')`,
      empates: sql<number>`count(*) filter (where ${games.tracksWinLoss} and ${matchParticipants.result} = 'draw')`,
    })
    .from(matchParticipants)
    .innerJoin(matches, eq(matches.id, matchParticipants.matchId))
    .innerJoin(profiles, eq(profiles.id, matchParticipants.userId))
    .innerJoin(games, eq(games.id, matches.gameId))
    .where(
      and(
        eq(matches.kind, kind),
        gameId ? eq(matches.gameId, gameId) : undefined,
        filtroBots(conBots),
      ),
    )
    .groupBy(profiles.id, profiles.displayName, profiles.nickname);

  const puntuaciones = await db
    .select({
      userId: matchParticipants.userId,
      gameId: matches.gameId,
      puntos: sql<number>`coalesce(sum(${matchParticipants.score}), 0)`,
    })
    .from(matchParticipants)
    .innerJoin(matches, eq(matches.id, matchParticipants.matchId))
    .innerJoin(games, eq(games.id, matches.gameId))
    .where(
      and(
        eq(matches.kind, kind),
        eq(games.tracksWinLoss, false),
        gameId ? eq(matches.gameId, gameId) : undefined,
        filtroBots(conBots),
      ),
    )
    .groupBy(matchParticipants.userId, matches.gameId);
  const puntosDe = new Map<string, Record<string, number>>();
  for (const p of puntuaciones) {
    puntosDe.set(p.userId, { ...puntosDe.get(p.userId), [p.gameId]: Number(p.puntos) });
  }

  return filas
    .map((f) => {
      const jugadas = Number(f.jugadas);
      const victorias = Number(f.victorias);
      return {
        userId: f.userId,
        nombre: f.nickname || f.displayName,
        jugadas,
        victorias,
        derrotas: Number(f.derrotas),
        empates: Number(f.empates),
        porcentajeVictoria:
          jugadas > 0 ? Math.round((victorias / jugadas) * 100) : 0,
        puntos: puntosDe.get(f.userId) ?? {},
      };
    })
    .sort(
      (a, b) =>
        b.victorias - a.victorias ||
        b.porcentajeVictoria - a.porcentajeVictoria ||
        b.jugadas - a.jugadas,
    );
}

export type ResultadoH2H = {
  jugadas: number;
  victoriasA: number;
  victoriasB: number;
  empates: number;
};

/**
 * Enfrentamiento directo entre dos jugadores en un juego (partidas `ranked` en
 * las que ambos participaron). En cada partida: gana A si A ganó y B no; gana B
 * en el caso simétrico; el resto cuenta como empate entre ellos.
 */
export async function headToHead(
  gameId: string,
  userA: string,
  userB: string,
  kind: MatchKind = "ranked",
  conBots = false,
): Promise<ResultadoH2H> {
  const filas = await db
    .select({
      matchId: matchParticipants.matchId,
      userId: matchParticipants.userId,
      result: matchParticipants.result,
    })
    .from(matchParticipants)
    .innerJoin(matches, eq(matches.id, matchParticipants.matchId))
    .where(
      and(
        eq(matches.kind, kind),
        eq(matches.gameId, gameId),
        inArray(matchParticipants.userId, [userA, userB]),
        filtroBots(conBots),
      ),
    );

  // Agrupa por partida y compara resultados de A y B.
  const porPartida = new Map<string, { a?: string; b?: string }>();
  for (const f of filas) {
    const entrada = porPartida.get(f.matchId) ?? {};
    if (f.userId === userA) entrada.a = f.result;
    if (f.userId === userB) entrada.b = f.result;
    porPartida.set(f.matchId, entrada);
  }

  const res: ResultadoH2H = {
    jugadas: 0,
    victoriasA: 0,
    victoriasB: 0,
    empates: 0,
  };
  for (const { a, b } of porPartida.values()) {
    if (!a || !b) continue; // ambos deben haber jugado
    res.jugadas++;
    if (a === "win" && b !== "win") res.victoriasA++;
    else if (b === "win" && a !== "win") res.victoriasB++;
    else res.empates++;
  }
  return res;
}

export type PartidaHistorial = {
  id: string;
  gameName: string;
  gameIcon: string | null;
  gameSlug: string;
  kind: MatchKind;
  playedAt: Date;
  participantes: {
    nombre: string;
    result: "win" | "loss" | "draw";
    score: number | null;
  }[];
};

/** Últimas partidas registradas, con sus participantes. */
export async function historial(
  limite = 20,
  conBots = false,
): Promise<PartidaHistorial[]> {
  const cabeceras = await db
    .select({
      id: matches.id,
      kind: matches.kind,
      playedAt: matches.playedAt,
      gameName: games.name,
      gameIcon: games.icon,
      gameSlug: games.slug,
    })
    .from(matches)
    .innerJoin(games, eq(games.id, matches.gameId))
    .where(filtroBots(conBots))
    .orderBy(desc(matches.playedAt))
    .limit(limite);

  if (cabeceras.length === 0) return [];

  const ids = cabeceras.map((c) => c.id);
  const parts = await db
    .select({
      matchId: matchParticipants.matchId,
      result: matchParticipants.result,
      score: matchParticipants.score,
      displayName: profiles.displayName,
      nickname: profiles.nickname,
    })
    .from(matchParticipants)
    .innerJoin(profiles, eq(profiles.id, matchParticipants.userId))
    .where(inArray(matchParticipants.matchId, ids));

  const porPartida = new Map<string, PartidaHistorial["participantes"]>();
  for (const p of parts) {
    const arr = porPartida.get(p.matchId) ?? [];
    arr.push({
      nombre: p.nickname || p.displayName,
      result: p.result,
      score: p.score,
    });
    porPartida.set(p.matchId, arr);
  }

  return cabeceras.map((c) => ({
    id: c.id,
    gameName: c.gameName,
    gameIcon: c.gameIcon,
    gameSlug: c.gameSlug,
    kind: c.kind,
    playedAt: c.playedAt,
    participantes: porPartida.get(c.id) ?? [],
  }));
}

/** Juegos que ya tienen al menos una partida registrada (para filtros). */
export async function juegosConPartidas() {
  const filas = await db
    .selectDistinct({ id: games.id, name: games.name, icon: games.icon })
    .from(matches)
    .innerJoin(games, eq(games.id, matches.gameId));
  return filas;
}
