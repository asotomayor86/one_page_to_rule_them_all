import Link from "next/link";
import { requireUser } from "@/auth/helpers";
import { getAllGames, getGamesForUser } from "@/db/queries/games";
import {
  getRoomsForUser,
  getLeaguesForUser,
  type Sala,
} from "@/db/queries/rooms";
import { listarPerfiles } from "@/db/queries/admin";
import { getTournamentsForUser } from "@/db/queries/tournaments";
import { Card, SeccionTitulo } from "@/components/ui";
import { RoomCard } from "@/components/room-card";
import { EnlaceMando } from "@/components/tv/enlace-mando";
import { JuegosPortada } from "@/components/juegos-portada";
import { PresentacionBots } from "@/components/presentacion-bots";
import { juegoPortada } from "@/lib/iconos-juegos";
import { LeagueSection } from "@/components/league-section";

export const dynamic = "force-dynamic";

export default async function HubPage() {
  const { profile } = await requireUser();
  const [juegos, catalogo, perfiles, salas, ligas, torneos] = await Promise.all([
    getGamesForUser(profile.id),
    profile.isAdmin ? getAllGames() : [],
    listarPerfiles(),
    getRoomsForUser(profile.id),
    getLeaguesForUser(profile.id),
    getTournamentsForUser(profile.id),
  ]);

  // Los administradores ven además, en cobre y al final, los juegos que no
  // tienen activados (inactivos o sin conceder), para poder probarlos.
  const sinActivar = catalogo.filter((c) => !juegos.some((j) => j.id === c.id));

  const soyJugador = (s: Sala) =>
    s.status === "open" && s.jugadores.some((j) => j.userId === profile.id);

  // Todas mis partidas pendientes en una sola lista: salas sueltas + partidos de
  // liga + cruces de torneo. Cada sala lleva su leagueId/tournamentId, así la
  // tarjeta se colorea sola según su origen.
  const pendientes: Sala[] = [
    ...salas,
    ...ligas.flatMap((l) => l.salas.filter(soyJugador)),
    ...torneos.flatMap((t) => t.salas.filter(soyJugador)),
  ];

  const totalPendientes = pendientes.length;

  return (
    <>
      <SeccionTitulo>
        Hola, {profile.nickname || profile.displayName} 👋
      </SeccionTitulo>

      {/* 1) Tus invitaciones (plegado por defecto; al desplegar, todas las salas) */}
      {totalPendientes === 0 ? (
        <>
          <SeccionTitulo>Tus invitaciones</SeccionTitulo>
          <Card>
            <p style={{ margin: 0, color: "var(--texto-suave)" }}>
              No tienes salas ni partidos pendientes. Para jugar, alguien tiene
              que invitarte, o pulsa un juego y abre una sala. También puedes
              participar en una{" "}
              <Link href="/ligas">Liga</Link> o un{" "}
              <Link href="/torneos">Torneo</Link>.
            </p>
          </Card>
        </>
      ) : (
        <LeagueSection
          name="Tus invitaciones"
          icon="📨"
          defaultOpen={false}
          subtitle={`${totalPendientes} pendiente${totalPendientes !== 1 ? "s" : ""}`}
        >
          <div
            style={{
              display: "grid",
              gap: "0.6rem",
              gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
            }}
          >
            {pendientes.map((s) => (
              <RoomCard
                key={s.id}
                sala={s}
                currentUserId={profile.id}
                // Las de liga y torneo no se cierran a mano.
                allowClose={!s.leagueId && !s.tournamentId}
              />
            ))}
          </div>
          <p style={{ margin: "0.2rem 0 0", fontSize: "0.78rem", color: "var(--texto-suave)" }}>
            <span style={{ color: "#9b8cff" }}>■</span> Sala suelta ·{" "}
            <span style={{ color: "#f5c451" }}>■</span> Liga ·{" "}
            <span style={{ color: "#46c98b" }}>■</span> Torneo
          </p>
        </LeagueSection>
      )}

      {/* 2) Juegos: un icono por juego */}
      <SeccionTitulo>Juegos</SeccionTitulo>
      {juegos.length + sinActivar.length === 0 ? (
        <Card>
          <p style={{ margin: 0, color: "var(--texto-suave)" }}>
            Todavía no tienes juegos activados. Pídele a un administrador que te
            dé acceso.
          </p>
        </Card>
      ) : (
        <JuegosPortada
          juegos={[
            ...juegos.map((j) => juegoPortada(j)),
            ...sinActivar.map((j) => juegoPortada(j, true)),
          ]}
          perfiles={perfiles.map((p) => ({
            id: p.id,
            nombre: p.nickname || p.displayName,
          }))}
          currentUserId={profile.id}
        />
      )}

      {/* 3) Los bots, si hay algún juego en el que retarlos */}
      {[...juegos, ...sinActivar].some((j) => juegoPortada(j).bot) && (
        <>
          <SeccionTitulo>Los bots</SeccionTitulo>
          <PresentacionBots />
        </>
      )}

      {/* 4) Competición familiar */}
      <SeccionTitulo>Competición familiar</SeccionTitulo>
      <Card>
        <p style={{ margin: "0 0 0.75rem", color: "var(--texto-suave)" }}>
          Mira quién va ganando y revisa los enfrentamientos.
        </p>
        {/* Misma rejilla que los botones de la portada: mismo ancho. */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(min(15rem, 100%), 1fr))",
            gap: "0.5rem",
            maxWidth: "32rem",
          }}
        >
          <Link
            href="/estadisticas"
            style={{
              textAlign: "center",
              padding: "0.5rem 0.9rem",
              borderRadius: 8,
              background: "var(--superficie-2)",
              border: "1px solid var(--borde)",
            }}
          >
            Ver estadísticas y ranking →
          </Link>
        </div>
      </Card>

      <EnlaceMando />
    </>
  );
}
