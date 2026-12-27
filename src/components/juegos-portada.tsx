"use client";

import { useRef, useState } from "react";
import { CreateRoomForm } from "@/components/create-room-form";
import { esTele, RUTA_PARTY } from "@/lib/tv/enlace";
import type { JuegoPortada } from "@/lib/iconos-juegos";

/**
 * Rejilla de iconos de la portada. Los juegos en solitario se abren al pulsar;
 * los de sala van directos a elegir rivales; y los que tienen los dos modos
 * preguntan antes si se juega contra la IA o en una sala. Los party se abren
 * directamente en la tele; en otra pantalla, se explica cómo.
 */
export function JuegosPortada({
  juegos,
  perfiles,
  currentUserId,
}: {
  juegos: JuegoPortada[];
  perfiles: { id: string; nombre: string }[];
  currentUserId: string;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [juego, setJuego] = useState<JuegoPortada | null>(null);
  const [paso, setPaso] = useState<"modo" | "sala" | "party">("modo");
  // Cambia en cada apertura: así el formulario empieza siempre limpio.
  const [vez, setVez] = useState(0);

  function abrirParty(j: JuegoPortada) {
    try {
      // La pantalla de la tele (/tv) lo lee para no tapar el juego con su QR: el
      // móvil deja de ser ratón y pasa a ser el mando del juego.
      sessionStorage.setItem(RUTA_PARTY, new URL(j.url, location.href).pathname);
    } catch {}
    location.href = j.url;
  }

  function abrir(j: JuegoPortada) {
    if (j.party && (window.top !== window.self || esTele(navigator.userAgent))) {
      return abrirParty(j);
    }
    setJuego(j);
    setPaso(j.party ? "party" : j.bot && j.sala ? "modo" : "sala");
    setVez((v) => v + 1);
    dialogo.current?.showModal();
  }

  return (
    <>
      <ul className="juegos-rejilla glass">
        {juegos.map((j) => {
          const contenido = (
            <>
              <span className="juego-marco">
                {j.imagen ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={j.imagen} alt="" width={96} height={96} />
                ) : (
                  <span className="juego-emoji" aria-hidden="true">
                    {j.icon || "🎮"}
                  </span>
                )}
                {j.sala && <span className="juego-insignia" data-modo="sala">SALA</span>}
                {j.bot && <span className="juego-insignia" data-modo="ia">IA</span>}
                {j.party && (
                  <>
                    <span className="juego-insignia" data-modo="party">PARTY</span>
                    <span className="juego-insignia" data-modo="tv">TV</span>
                  </>
                )}
              </span>
              <span>
                {j.name}
                {j.prueba && <span className="sr-only"> (sin activar)</span>}
              </span>
            </>
          );
          // <a> y no <Link>: cada juego es otra app, servida por un rewrite.
          const directo = j.solo ? j.url : j.sala ? null : j.bot;
          return (
            <li key={j.id}>
              {directo ? (
                <a className="juego-icono"
                  data-prueba={j.prueba || undefined} href={directo}>
                  {contenido}
                </a>
              ) : (
                <button
                  type="button"
                  className="juego-icono"
                  data-prueba={j.prueba || undefined}
                  aria-haspopup="dialog"
                  onClick={() => abrir(j)}
                >
                  {contenido}
                </button>
              )}
            </li>
          );
        })}
      </ul>

      <dialog
        ref={dialogo}
        className="juego-dialogo"
        aria-labelledby="juego-dialogo-titulo"
        onClick={(e) => {
          // Pulsar fuera del panel (el fondo es el propio <dialog>) lo cierra.
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        {juego && (
          <div className="juego-dialogo-panel">
            <header>
              {juego.imagen && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={juego.imagen}
                  alt=""
                  width={48}
                  height={48}
                  data-prueba={juego.prueba || undefined}
                />
              )}
              <h2 id="juego-dialogo-titulo">{juego.name}</h2>
              <button
                type="button"
                className="juego-cerrar"
                aria-label="Cerrar"
                onClick={() => dialogo.current?.close()}
              >
                ✕
              </button>
            </header>

            {juego.prueba && (
              <p className="juego-aviso-prueba">
                Juego sin activar: lo ves para probarlo como administrador.
              </p>
            )}

            {paso === "party" ? (
              <>
                <p>
                  <strong>Se juega en la tele.</strong> Abre allí{" "}
                  <strong>gamehub.family/tv</strong> o la app GameHub y pulsa este
                  mismo icono.
                </p>
                <p>
                  Los jugadores se apuntan en el momento, sin cuenta. Al terminar no se
                  guarda nada.
                </p>
                <button
                  type="button"
                  className="juego-modo"
                  data-modo="party"
                  onClick={() => abrirParty(juego)}
                >
                  Abrir en esta pantalla
                </button>
                <p className="juego-nota">
                  Útil con un portátil conectado a la tele.
                </p>
              </>
            ) : paso === "modo" && juego.bot ? (
              <>
                <p>¿Cómo quieres jugar?</p>
                <a className="juego-modo" data-modo="ia" href={juego.bot}>
                  Contra la IA
                </a>
                <button
                  type="button"
                  className="juego-modo"
                  data-modo="sala"
                  onClick={() => setPaso("sala")}
                >
                  Abrir una sala
                </button>
                {juego.extra && (
                  <a className="juego-extra" href={juego.extra.url}>
                    {juego.extra.texto}
                  </a>
                )}
              </>
            ) : (
              <>
                <CreateRoomForm
                  key={vez}
                  juego={juego}
                  perfiles={perfiles}
                  currentUserId={currentUserId}
                />
                {juego.bot && (
                  <button
                    type="button"
                    className="juego-extra"
                    onClick={() => setPaso("modo")}
                  >
                    ← Cambiar de modo
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </dialog>
    </>
  );
}
