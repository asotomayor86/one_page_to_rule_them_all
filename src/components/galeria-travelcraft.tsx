"use client";

/**
 * Selfies de un jugador de TravelCraft. Los sirve el propio juego bajo
 * /travelcraft (rewrite del hub): el navegador manda la cookie de sesión del hub
 * y el juego comprueba con ella que quien mira tiene cuenta.
 */
import { useEffect, useRef, useState } from "react";
import { Card } from "@/components/ui";

type Foto = { id: string; pais: string; nivel: number; puntos: number; fecha: number };
type Galeria = { fotos: Foto[]; total: number };

const NIVELES = ["Fácil", "Media", "Difícil"];
const API = "/travelcraft/api";

const fecha = (ms: number) =>
  new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long", year: "numeric" }).format(new Date(ms));

export function GaleriaTravelcraft({ userId }: { userId: string }) {
  const [datos, setDatos] = useState<Galeria | null>(null);
  const [error, setError] = useState(false);
  const [abierta, setAbierta] = useState<Foto | null>(null);
  const dialogo = useRef<HTMLDialogElement>(null);
  const jugador = encodeURIComponent(userId);
  const imagen = (f: Foto) =>
    `${API}/imagen/?jugador=${jugador}&id=${f.id}&v=${Math.round(f.fecha)}`;

  useEffect(() => {
    const control = new AbortController();
    fetch(`${API}/galeria/?jugador=${jugador}`, { signal: control.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then(setDatos)
      .catch(() => {
        if (!control.signal.aborted) setError(true);
      });
    return () => control.abort();
  }, [jugador]);

  useEffect(() => {
    if (abierta) dialogo.current?.showModal();
  }, [abierta]);

  if (error || !datos || datos.fotos.length === 0) {
    return (
      <Card>
        <p role="status" style={{ margin: 0, color: "var(--texto-suave)" }}>
          {error
            ? "No se han podido cargar las fotos. Recarga la página para volver a intentarlo."
            : datos
              ? "Todavía no hay fotos en esta galería."
              : "Cargando fotos…"}
        </p>
      </Card>
    );
  }

  const puntos = datos.fotos.reduce((n, f) => n + f.puntos, 0);
  return (
    <>
      <p style={{ margin: "0 0 0.75rem", color: "var(--texto-suave)" }}>
        {datos.fotos.length} de {datos.total} fotos · {puntos} {puntos === 1 ? "punto" : "puntos"}
      </p>
      <div
        style={{
          display: "grid",
          gap: "0.75rem",
          gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))",
        }}
      >
        {datos.fotos.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setAbierta(f)}
            style={{
              display: "flex",
              flexDirection: "column",
              padding: "0.5rem",
              border: "1px solid var(--borde)",
              borderRadius: 10,
              background: "var(--superficie)",
              color: "var(--texto)",
              font: "inherit",
              textAlign: "left",
              cursor: "pointer",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- imagen privada: no pasa por el optimizador */}
            <img
              src={imagen(f)}
              alt={`Selfie en ${f.pais}`}
              loading="lazy"
              style={{ width: "100%", aspectRatio: "1080 / 1370", objectFit: "cover", borderRadius: 6, display: "block" }}
            />
            <span style={{ display: "block", marginTop: "0.4rem", fontWeight: 600 }}>{f.pais}</span>
            <span style={{ fontSize: "0.8rem", color: "var(--texto-suave)" }}>
              {NIVELES[f.nivel]} · {"★".repeat(f.nivel + 1)}
            </span>
          </button>
        ))}
      </div>

      <dialog
        ref={dialogo}
        onClose={() => setAbierta(null)}
        onClick={(e) => e.target === e.currentTarget && dialogo.current?.close()}
        aria-label={abierta ? `Selfie en ${abierta.pais}` : undefined}
        style={{
          margin: "auto",
          padding: "0.9rem",
          border: "1px solid var(--borde)",
          borderRadius: 14,
          background: "var(--fondo)",
          color: "var(--texto)",
          maxWidth: "min(560px, calc(100vw - 16px))",
          textAlign: "center",
        }}
      >
        {abierta && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imagen(abierta)}
              alt={`Selfie en ${abierta.pais}`}
              style={{ display: "block", margin: "0 auto", maxWidth: "100%", maxHeight: "calc(100dvh - 150px)", borderRadius: 8 }}
            />
            <p style={{ margin: "0.6rem 0" }}>
              <strong>{abierta.pais}</strong> · {NIVELES[abierta.nivel]} · {fecha(abierta.fecha)}
            </p>
            <button
              type="button"
              onClick={() => dialogo.current?.close()}
              style={{
                padding: "0.5rem 1.2rem",
                borderRadius: 8,
                border: "1px solid var(--borde)",
                background: "var(--superficie-2)",
                color: "var(--texto)",
                font: "inherit",
                cursor: "pointer",
              }}
            >
              Cerrar
            </button>
          </>
        )}
      </dialog>
    </>
  );
}
