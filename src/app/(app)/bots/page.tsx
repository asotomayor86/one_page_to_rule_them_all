import type { Metadata } from "next";
import { requireUser } from "@/auth/helpers";
import { getAllGames, getGamesForUser } from "@/db/queries/games";
import { SeccionTitulo } from "@/components/ui";
import { PresentacionBots } from "@/components/presentacion-bots";
import { juegoPortada } from "@/lib/iconos-juegos";

export const metadata: Metadata = { title: "Los bots" };
export const dynamic = "force-dynamic";

export default async function BotsPage() {
  const { profile } = await requireUser();
  // Mismo criterio que la portada: un admin puede probar todo el catálogo.
  const juegos = profile.isAdmin
    ? await getAllGames()
    : await getGamesForUser(profile.id);
  const bots = juegos.map((j) => juegoPortada(j).bot ?? "");

  return (
    <>
      <SeccionTitulo>Los bots</SeccionTitulo>
      <p style={{ margin: "0 0 1rem", color: "var(--texto-suave)" }}>
        Cinco rivales siempre disponibles, del más despistado al más temible.
      </p>
      <PresentacionBots
        ajedrez={bots.some((u) => u.startsWith("/ajedrez"))}
        cronos={bots.some((u) => u.startsWith("/cronos"))}
      />
    </>
  );
}
