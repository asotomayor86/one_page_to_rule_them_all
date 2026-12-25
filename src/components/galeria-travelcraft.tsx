"use client";

/**
 * Colección de un jugador de TravelCraft, igual que «Mi colección» dentro del
 * juego: todos los países con sus tres niveles, conseguidos o no. La sirve el propio juego bajo
 * /travelcraft (rewrite del hub): el navegador manda la cookie de sesión del hub
 * y el juego comprueba con ella que quien mira tiene cuenta.
 */
import { useEffect, useRef, useState } from "react";
import { Card } from "@/components/ui";

type Foto = { id: string; pais: string; nivel: number; puntos: number; fecha: number };
type Galeria = { fotos: Foto[]; paises: { codigo: string; pais: string }[] };

const NIVELES = ["Fácil", "Media", "Difícil"];
const API = "/travelcraft/api";
// Proporción de las fotos del juego
const hueco = { display: "block", width: "100%", aspectRatio: "1080 / 1370", marginBottom: "0.25rem" };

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

  if (error || !datos) {
    return (
      <Card>
        <p role="status" style={{ margin: 0, color: "var(--texto-suave)" }}>
          {error
            ? "No se han podido cargar las fotos. Recarga la página para volver a intentarlo."
            : "Cargando fotos…"}
        </p>
      </Card>
    );
  }

  const puntos = datos.fotos.reduce((n, f) => n + f.puntos, 0);
  const porId = new Map(datos.fotos.map((f) => [f.id, f]));
  // Mismo orden que en el juego: primero los países con más fotos y, a igualdad, por nombre.
  const paises = datos.paises
    .map((p) => {
      const niveles = NIVELES.map((_, n) => porId.get(`${p.codigo}-${n}`));
      return { ...p, niveles, hechas: niveles.filter(Boolean).length };
    })
    .sort((a, b) => b.hechas - a.hechas || a.pais.localeCompare(b.pais, "es"));
  const completos = paises.filter((p) => p.hechas === 3).length;

  return (
    <>
      <p style={{ margin: "0 0 1rem", color: "var(--texto-suave)" }}>
        {datos.fotos.length} de {paises.length * 3} fotos · {completos} de {paises.length} países
        completos · {puntos} {puntos === 1 ? "punto" : "puntos"}
      </p>
      <div
        style={{
          display: "grid",
          gap: "1rem",
          gridTemplateColumns: "repeat(auto-fill, minmax(min(270px, 100%), 1fr))",
        }}
      >
        {paises.map((p) => (
          <section key={p.codigo}>
            <h3 style={{ margin: "0 0 0.4rem", fontSize: "0.95rem" }}>
              {p.pais}
              {p.hechas === 3 && <span style={{ color: "var(--verde)" }}> · completo</span>}
            </h3>
            <div
              style={{
                display: "grid",
                gap: "0.4rem",
                gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
              }}
            >
              {p.niveles.map((f, n) => (
                <button
                  key={n}
                  type="button"
                  disabled={!f}
                  onClick={() => f && setAbierta(f)}
                  aria-label={`${p.pais}, ${NIVELES[n]}${f ? "" : ": sin conseguir"}`}
                  style={{
                    padding: "0 0 0.25rem",
                    overflow: "hidden",
                    border: "1px solid var(--borde)",
                    borderRadius: 10,
                    background: "var(--superficie)",
                    color: "var(--texto-suave)",
                    font: "inherit",
                    fontSize: "0.8rem",
                    fontWeight: 600,
                    textAlign: "center",
                    cursor: f ? "pointer" : "default",
                  }}
                >
                  {f ? (
                    // eslint-disable-next-line @next/next/no-img-element -- imagen privada: no pasa por el optimizador
                    <img
                      src={imagen(f)}
                      alt=""
                      loading="lazy"
                      style={{ ...hueco, objectFit: "cover" }}
                    />
                  ) : (
                    <span aria-hidden="true" style={{ ...hueco, display: "grid", placeItems: "center", fontSize: "1rem" }}>
                      ?
                    </span>
                  )}
                  {NIVELES[n]}
                </button>
              ))}
            </div>
          </section>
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
