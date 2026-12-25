import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { db, games, userGames, type Game } from "@/db";

/**
 * Juegos visibles para un usuario en el hub (portada, salas, ligas y torneos):
 * los activos que tiene concedidos en /admin/usuarios (`user_games`). Se aplica
 * también a los administradores.
 */
export async function getGamesForUser(userId: string): Promise<Game[]> {
  const filas = await db
    .select({ game: games })
    .from(games)
    .innerJoin(
      userGames,
      and(eq(userGames.gameId, games.id), eq(userGames.userId, userId)),
    )
    .where(eq(games.active, true))
    .orderBy(asc(games.name));
  return filas.map((f) => f.game);
}

/** Todos los juegos del catálogo (para el panel de admin). */
export async function getAllGames(): Promise<Game[]> {
  return db.select().from(games).orderBy(asc(games.name));
}
