"use client";

import { useRef, useState } from "react";
import { estiloCampo } from "@/components/ui";
import { textoInvitacion, type JuegoInvitable } from "@/lib/invitaciones";

/**
 * Botón que abre un mensaje de invitación a un juego (elegible y editable) para
 * copiarlo y pegarlo en WhatsApp. `juegos` llega con el más nuevo primero.
 */
export function InvitarJuegoButton({
  nombre,
  email,
  juegos,
}: {
  nombre: string;
  email: string;
  juegos: JuegoInvitable[];
}) {
  const escribir = (slug: string) => {
    const juego = juegos.find((j) => j.slug === slug);
    return juego ? textoInvitacion(juego, { nombre, email }) : "";
  };
  const [abierto, setAbierto] = useState(false);
  const [slug, setSlug] = useState(juegos[0]?.slug ?? "");
  const [texto, setTexto] = useState(() => escribir(slug));
  const [estado, setEstado] = useState<"" | "ok" | "error">("");
  const area = useRef<HTMLTextAreaElement>(null);

  if (juegos.length === 0) return null;

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setEstado("ok");
    } catch {
      // Sin permiso de portapapeles: se deja seleccionado para copiarlo a mano.
      area.current?.focus();
      area.current?.select();
      setEstado("error");
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
      <button
        type="button"
        aria-expanded={abierto}
        onClick={() => setAbierto(!abierto)}
        style={{
          alignSelf: "flex-start",
          fontSize: "0.85rem",
          padding: "0.4rem 0.8rem",
          borderRadius: 999,
          cursor: "pointer",
          border: "1px solid var(--borde)",
          background: "transparent",
          color: "var(--texto)",
          fontWeight: 600,
        }}
      >
        {abierto ? "Cerrar invitación" : "Invitar a un juego"}
      </button>

      {abierto && (
        <>
          <select
            aria-label="Juego al que invitas"
            value={slug}
            onChange={(e) => {
              setSlug(e.target.value);
              setTexto(escribir(e.target.value));
              setEstado("");
            }}
            style={estiloCampo}
          >
            {juegos.map((j) => (
              <option key={j.slug} value={j.slug}>
                {j.name}
              </option>
            ))}
          </select>
          <textarea
            ref={area}
            aria-label={`Mensaje para ${nombre}`}
            value={texto}
            onChange={(e) => {
              setTexto(e.target.value);
              setEstado("");
            }}
            rows={14}
            style={{ ...estiloCampo, resize: "vertical", lineHeight: 1.45 }}
          />
          <button
            type="button"
            onClick={copiar}
            style={{
              padding: "0.6rem",
              borderRadius: 8,
              border: "none",
              background: "var(--acento-fuerte)",
              color: "white",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {estado === "ok" ? "✓ Copiado" : "Copiar mensaje"}
          </button>
          <span
            role="status"
            style={{ fontSize: "0.85rem", color: "var(--texto-suave)" }}
          >
            {estado === "ok" && `Pégalo en el WhatsApp de ${nombre}.`}
            {estado === "error" &&
              "No se ha podido copiar solo. El texto está seleccionado: cópialo a mano."}
          </span>
        </>
      )}
    </div>
  );
}
