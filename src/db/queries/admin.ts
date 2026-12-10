import "server-only";
import { asc, notLike } from "drizzle-orm";
import { getAuth } from "@/auth/server";
import { db, profiles, userGames } from "@/db";
import { PREFIJO_BOT } from "@/lib/bots";

export type UsuarioAdmin = {
  id: string;
  email: string;
  name: string;
  isAdmin: boolean;
  nickname: string | null;
  gameIds: string[];
};

export type ResultadoUsuarios = {
  usuarios: UsuarioAdmin[];
  // Mensaje para mostrar con <Aviso tipo="error"> si algo falló, sin tirar
  // abajo la página entera (antes se lanzaba un throw aquí; mejor devolver el
  // fallo como dato y dejar que la página decida cómo mostrarlo).
  error: string | null;
};

/**
 * Lista de usuarios para el panel: combina los usuarios de Neon Auth (para el
 * email) con nuestra tabla `profiles` (nombre, apodo, admin) y sus permisos.
 */
export async function listarUsuarios(): Promise<ResultadoUsuarios> {
  const { data, error } = await getAuth().admin.listUsers({ query: { limit: 500 } });
  if (error) {
    // Causa típica: el rol `admin` de Neon Auth de tu sesión (distinto de
    // `profiles.is_admin`) no está fijado o caducó — revisa la Consola de
    // Neon → Auth → Users, o vuelve a iniciar sesión.
    console.error("admin.listUsers falló:", error);
    return {
      usuarios: [],
      error:
        `No se pudo listar los usuarios (Neon Auth): ${error.message ?? "sin detalle"}. ` +
        "Suele ser que tu sesión perdió el rol 'admin' de Neon Auth (distinto de profiles.is_admin) " +
        "— revisa la Consola de Neon → Auth → Users, o cierra sesión y vuelve a entrar.",
    };
  }
  const authUsers = (data?.users ?? []) as Array<{
    id: string;
    email: string;
    name?: string | null;
  }>;

  const perfiles = await db.select().from(profiles);
  const permisos = await db.select().from(userGames);

  const perfilPorId = new Map(perfiles.map((p) => [p.id, p]));
  const juegosPorUsuario = new Map<string, string[]>();
  for (const up of permisos) {
    const arr = juegosPorUsuario.get(up.userId) ?? [];
    arr.push(up.gameId);
    juegosPorUsuario.set(up.userId, arr);
  }

  const usuarios = authUsers
    .map((u) => {
      const p = perfilPorId.get(u.id);
      return {
        id: u.id,
        email: u.email,
        name: p?.displayName ?? u.name ?? u.email,
        isAdmin: p?.isAdmin ?? false,
        nickname: p?.nickname ?? null,
        gameIds: juegosPorUsuario.get(u.id) ?? [],
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, "es"));

  return { usuarios, error: null };
}

/**
 * Perfiles simples (id + nombre) para selectores, p. ej. registrar partida.
 * Los bots solo se incluyen si se piden (estadísticas "con bots").
 */
export async function listarPerfiles(incluirBots = false) {
  return db
    .select({
      id: profiles.id,
      displayName: profiles.displayName,
      nickname: profiles.nickname,
    })
    .from(profiles)
    .where(incluirBots ? undefined : notLike(profiles.id, `${PREFIJO_BOT}%`))
    .orderBy(asc(profiles.displayName));
}
