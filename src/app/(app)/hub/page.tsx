import Link from "next/link";
import { requireUser } from "@/auth/helpers";
import { getGamesForUser } from "@/db/queries/games";
import {
  getRoomsForUser,
  getLeaguesForUser,
  type Sala,
} from "@/db/queries/rooms";
import { getTournamentsForUser } from "@/db/queries/tournaments";
import { Card, SeccionTitulo } from "@/components/ui";
import { RoomCard } from "@/components/room-card";
import { LeagueSection } from "@/components/league-section";

export const dynamic = "force-dynamic";

export default async function HubPage() {
  const { profile } = await requireUser();
  const [juegos, salas, ligas, torneos] = await Promise.all([
    getGamesForUser(profile.id),
    getRoomsForUser(profile.id),
    getLeaguesForUser(profile.id),
    getTournamentsForUser(profile.id),
  ]);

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

  // Partidas contra bots del ajedrez. Si el juego está oculto, no hay botón.
  const hayAjedrez = juegos.some((j) => /ajedrez|chess/i.test(`${j.slug} ${j.url}`));

  // Cronos: contra los mismos bots que el ajedrez, o contra otra persona por sala.
  const hayCronos = juegos.some((j) => j.slug === "cronos");

  // Travelcraft se juega en solitario, sin sala: se entra directamente desde aquí.
  const hayTravelcraft = juegos.some((j) => j.slug === "travelcraft");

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
              que invitarte desde <Link href="/salas">Salas</Link>, una{" "}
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
              <RoomCard key={s.id} sala={s} currentUserId={profile.id} />
            ))}
          </div>
          <p style={{ margin: "0.2rem 0 0", fontSize: "0.78rem", color: "var(--texto-suave)" }}>
            <span style={{ color: "#9b8cff" }}>■</span> Sala suelta ·{" "}
            <span style={{ color: "#f5c451" }}>■</span> Liga ·{" "}
            <span style={{ color: "#46c98b" }}>■</span> Torneo
          </p>
        </LeagueSection>
      )}

      {/* Jugar sin invitación: contra el bot del ajedrez */}
      {hayAjedrez && (
        <>
          <SeccionTitulo>Ajedrez</SeccionTitulo>
          <Card>
            <p style={{ margin: "0 0 0.75rem", color: "var(--texto-suave)" }}>
              Echa una partida de ajedrez contra un bot (cinco niveles) o repasa
              las que ya has jugado.
            </p>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(min(15rem, 100%), 1fr))",
                gap: "0.5rem",
                maxWidth: "32rem",
              }}
            >
              {/* <a> y no <Link>: /ajedrez es otra app, servida por un rewrite. */}
              <a
                href="/ajedrez/bot"
                style={{
                  textAlign: "center",
                  padding: "0.5rem 0.9rem",
                  borderRadius: 8,
                  background: "var(--acento-fuerte)",
                  color: "white",
                  fontWeight: 600,
                }}
              >
                🤖 Jugar contra el bot
              </a>
              <a
                href="/ajedrez/partidas"
                style={{
                  textAlign: "center",
                  padding: "0.5rem 0.9rem",
                  borderRadius: 8,
                  background: "var(--superficie-2)",
                  border: "1px solid var(--borde)",
                }}
              >
                📋 Mis partidas y análisis
              </a>
            </div>
          </Card>
        </>
      )}

      {hayCronos && (
        <>
          <SeccionTitulo>Cronos</SeccionTitulo>
          <Card>
            <p style={{ margin: "0 0 0.75rem", color: "var(--texto-suave)" }}>
              Duelo de cartas contra un bot (cinco niveles) o contra alguien de la
              familia, creando una sala.
            </p>
            {/* Misma rejilla que los botones del ajedrez: mismo ancho. */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(min(15rem, 100%), 1fr))",
                gap: "0.5rem",
                maxWidth: "32rem",
              }}
            >
              {/* <a> y no <Link>: /cronos es otra app, servida por un rewrite. */}
              <a
                href="/cronos/?bot=1"
                style={{
                  textAlign: "center",
                  padding: "0.5rem 0.9rem",
                  borderRadius: 8,
                  background: "var(--acento-fuerte)",
                  color: "white",
                  fontWeight: 600,
                }}
              >
                🤖 Jugar contra el bot
              </a>
              <Link
                href="/salas"
                style={{
                  textAlign: "center",
                  padding: "0.5rem 0.9rem",
                  borderRadius: 8,
                  background: "var(--superficie-2)",
                  border: "1px solid var(--borde)",
                }}
              >
                👥 Crear una sala
              </Link>
            </div>
          </Card>
        </>
      )}

      {/* Travelcraft: individual, siempre disponible */}
      {hayTravelcraft && (
        <>
          <SeccionTitulo>TravelCraft</SeccionTitulo>
          <Card>
            <p style={{ margin: "0 0 0.75rem", color: "var(--texto-suave)" }}>
              Pinta tu personaje, viaja por el mundo y consigue selfies con
              monumentos acertando preguntas.
            </p>
            {/* Misma rejilla que los botones del ajedrez: mismo ancho. */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(min(15rem, 100%), 1fr))",
                gap: "0.5rem",
                maxWidth: "32rem",
              }}
            >
              {/* <a> y no <Link>: /travelcraft es otra app, servida por un rewrite. */}
              <a
                href="/travelcraft/"
                style={{
                  textAlign: "center",
                  padding: "0.5rem 0.9rem",
                  borderRadius: 8,
                  background: "var(--acento-fuerte)",
                  color: "white",
                  fontWeight: 600,
                }}
              >
                🌍 Jugar a TravelCraft
              </a>
            </div>
          </Card>
        </>
      )}

      {/* 2) Competición familiar */}
      <SeccionTitulo>Competición familiar</SeccionTitulo>
      <Card>
        <p style={{ margin: "0 0 0.75rem", color: "var(--texto-suave)" }}>
          Mira quién va ganando y revisa los enfrentamientos.
        </p>
        {/* Misma rejilla que los botones del ajedrez: mismo ancho. */}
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

      {/* 3) Juegos disponibles (plegado por defecto) */}
      <LeagueSection
        name="Juegos disponibles"
        icon="🎮"
        defaultOpen={false}
        subtitle={`${juegos.length}`}
      >
        {juegos.length === 0 ? (
          <Card>
            <p style={{ margin: 0, color: "var(--texto-suave)" }}>
              Todavía no hay juegos disponibles. Un administrador puede darlos de
              alta desde el panel de administración.
            </p>
          </Card>
        ) : (
          <div
            style={{
              display: "grid",
              gap: "0.9rem",
              gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
            }}
          >
            {juegos.map((juego) => (
              <Card
                key={juego.id}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.6rem",
                }}
              >
                <div style={{ fontSize: "2rem", lineHeight: 1 }}>
                  {juego.icon || "🎮"}
                </div>
                <div style={{ fontWeight: 700 }}>{juego.name}</div>
                {juego.description && (
                  <p
                    style={{
                      margin: 0,
                      fontSize: "0.85rem",
                      color: "var(--texto-suave)",
                      flex: 1,
                    }}
                  >
                    {juego.description}
                  </p>
                )}
              </Card>
            ))}
          </div>
        )}
      </LeagueSection>
    </>
  );
}
