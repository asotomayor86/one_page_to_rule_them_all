/**
 * Bots contra los que se puede jugar (hoy, en el ajedrez y en Cronos). Para el hub son
 * jugadores con una fila en `profiles`, así sus partidas entran en las
 * estadísticas, pero no se pueden elegir en salas, ligas ni torneos.
 *
 * Se reconocen por el prefijo del id (los de Neon Auth son UUID, no chocan).
 * Su perfil se crea al recibir su primer resultado.
 */
export const PREFIJO_BOT = "bot-";

/** De más fácil (nivel 1) a más difícil (nivel 5). */
export const BOTS = [
  { id: "bot-mochibot", nombre: "Mochibot" },
  { id: "bot-ziggybot", nombre: "Ziggybot" },
  { id: "bot-suribot", nombre: "Suribot" },
  { id: "bot-freyabot", nombre: "Freyabot" },
  { id: "bot-ragnarbot", nombre: "Ragnarbot" },
] as const;

export function esBot(userId: string): boolean {
  return userId.startsWith(PREFIJO_BOT);
}
