"use client";

import Link from "next/link";
import { useState } from "react";
import type { FilaRanking } from "@/db/queries/stats";

type Columna = keyof Pick<
  FilaRanking,
  "jugadas" | "victorias" | "derrotas" | "empates" | "porcentajeVictoria"
>;

/** Valor de una columna: estadística general o puntos del juego con ese id. */
function valor(f: FilaRanking, clave: string): number {
  const c = columnas.find((x) => x.key === clave);
  return c ? f[c.key] : (f.puntos[clave] ?? 0);
}

const columnas: { key: Columna; label: string }[] = [
  { key: "jugadas", label: "PJ" },
  { key: "victorias", label: "V" },
  { key: "derrotas", label: "D" },
  { key: "empates", label: "E" },
  { key: "porcentajeVictoria", label: "% Vic." },
];

/**
 * Tabla de ranking ordenable (clic en cabeceras). El líder se destaca.
 * `juegosPuntos`: juegos de puntuación, con una columna de puntos cada uno.
 * `ordenInicial`: columna o id de juego por el que se ordena al entrar.
 * `soloPuntos`: oculta victorias y derrotas (en un juego de puntos siempre son 0).
 * `galeria`: ruta base de la galería; si se pasa, cada jugador lleva su enlace.
 */
export function RankingTable({
  filas,
  juegosPuntos,
  ordenInicial = "victorias",
  soloPuntos = false,
  galeria,
}: {
  filas: FilaRanking[];
  juegosPuntos: { id: string; name: string }[];
  ordenInicial?: string;
  soloPuntos?: boolean;
  galeria?: string;
}) {
  const [orden, setOrden] = useState<string>(ordenInicial);
  const [desc, setDesc] = useState(true);

  if (filas.length === 0) {
    return (
      <p style={{ color: "var(--texto-suave)" }}>
        Aún no hay partidas oficiales para este ranking.
      </p>
    );
  }

  const ordenadas = [...filas].sort((a, b) => {
    const d = valor(a, orden) - valor(b, orden);
    return desc ? -d : d;
  });

  function ordenarPor(c: string) {
    if (c === orden) setDesc((v) => !v);
    else {
      setOrden(c);
      setDesc(true);
    }
  }

  const thStyle: React.CSSProperties = {
    padding: "0.5rem 0.4rem",
    textAlign: "center",
    cursor: "pointer",
    color: "var(--texto-suave)",
    fontSize: "0.8rem",
    userSelect: "none",
    whiteSpace: "nowrap",
  };
  const tdStyle: React.CSSProperties = {
    padding: "0.5rem 0.4rem",
    textAlign: "center",
  };

  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ borderBottom: "1px solid var(--borde)" }}>
            <th style={{ ...thStyle, textAlign: "left" }}>#</th>
            <th style={{ ...thStyle, textAlign: "left" }}>Jugador</th>
            {[...(soloPuntos ? [] : columnas), ...juegosPuntos.map((j) => ({ key: j.id, label: j.name }))].map((c) => (
              <th
                key={c.key}
                style={thStyle}
                onClick={() => ordenarPor(c.key)}
                title="Ordenar"
              >
                {c.label}
                {orden === c.key ? (desc ? " ↓" : " ↑") : ""}
              </th>
            ))}
            {galeria && <th style={{ ...thStyle, cursor: "default" }}>Galería</th>}
          </tr>
        </thead>
        <tbody>
          {ordenadas.map((f, i) => (
            <tr
              key={f.userId}
              style={{
                borderBottom: "1px solid var(--borde)",
                background: i === 0 ? "rgba(245,196,81,0.08)" : "transparent",
              }}
            >
              <td style={{ ...tdStyle, textAlign: "left" }}>
                {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : i + 1}
              </td>
              <td
                style={{
                  ...tdStyle,
                  textAlign: "left",
                  fontWeight: i === 0 ? 700 : 400,
                }}
              >
                {f.nombre}
              </td>
              {!soloPuntos && (
                <>
              <td style={tdStyle}>{f.jugadas}</td>
              <td style={{ ...tdStyle, color: "var(--verde)" }}>{f.victorias}</td>
              <td style={{ ...tdStyle, color: "var(--rojo)" }}>{f.derrotas}</td>
              <td style={{ ...tdStyle, color: "var(--oro)" }}>{f.empates}</td>
              <td style={{ ...tdStyle, fontWeight: 600 }}>
                {f.porcentajeVictoria}%
              </td>
                </>
              )}
              {juegosPuntos.map((j) => (
                <td key={j.id} style={{ ...tdStyle, fontWeight: 600, color: "var(--oro)" }}>
                  {f.puntos[j.id] ?? 0}
                </td>
              ))}
              {galeria && (
                <td style={{ ...tdStyle, whiteSpace: "nowrap" }}>
                  <Link
                    href={`${galeria}/${encodeURIComponent(f.userId)}`}
                    aria-label={`Ver la galería de ${f.nombre}`}
                    style={{ fontWeight: 600, color: "var(--acento)" }}
                  >
                    🖼️ Ver
                  </Link>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
