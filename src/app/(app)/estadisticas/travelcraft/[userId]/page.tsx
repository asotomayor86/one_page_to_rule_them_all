import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/auth/helpers";
import { listarPerfiles } from "@/db/queries/admin";
import { GaleriaTravelcraft } from "@/components/galeria-travelcraft";
import { SeccionTitulo } from "@/components/ui";

export const dynamic = "force-dynamic";

/** Galería de selfies de un jugador de TravelCraft, visible para toda la familia. */
export default async function GaleriaPage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const userId = decodeURIComponent((await params).userId);
  const [{ profile }, perfiles] = await Promise.all([requireUser(), listarPerfiles()]);
  const jugador = perfiles.find((p) => p.id === userId);
  if (!jugador) notFound();

  return (
    <>
      <p style={{ margin: "0 0 0.25rem", fontSize: "0.9rem" }}>
        <Link href="/estadisticas">← Volver a estadísticas</Link>
      </p>
      <SeccionTitulo>
        🖼️{" "}
        {profile.id === userId
          ? "Tu galería de TravelCraft"
          : `Galería de ${jugador.nickname || jugador.displayName}`}
      </SeccionTitulo>
      <GaleriaTravelcraft userId={userId} />
    </>
  );
}
