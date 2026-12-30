"use client";

import { useEffect, useRef, useState } from "react";
import type { DataConnection, Peer } from "peerjs";
import {
  CADUCA_CODIGO_MS,
  idCodigo,
  idPeer,
  nuevoCodigo,
  LATIDO_MS,
  nuevoSecreto,
  opcionesPeer,
  RUTA_PARTY,
  SIN_LATIDO_MS,
  SIN_TELE,
  esSecreto,
  type DeMovil,
  type DeTele,
} from "@/lib/tv/enlace";
import { Raton } from "@/lib/tv/raton";
import css from "./tv.module.css";

const GUARDADO = "gamehub-tele";
// Ancho con el que se dibuja el hub, sea cual sea el de la tele: en una de 1920 se
// amplía para leerlo desde el sofá, y en un Fire TV (que dice medir 960) se reduce.
const ANCHO = 1280;

type Estado = "preparando" | "esperando" | "conectado" | "cortado" | "sin-servicio" | "incompatible";

// Algunas teles solo tienen la versión antigua, con prefijo.
type DocumentoViejo = Document & { webkitFullscreenElement?: Element | null };
type ElementoViejo = HTMLElement & { webkitRequestFullscreen?: () => void };

const enCompleta = () =>
  !!(document.fullscreenElement ?? (document as DocumentoViejo).webkitFullscreenElement);

export function PantallaTele() {
  const marco = useRef<HTMLIFrameElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const escala = useRef(1);
  const [estado, setEstado] = useState<Estado>("preparando");
  const [qr, setQr] = useState("");
  const [codigo, setCodigo] = useState("");
  const [oculto, setOculto] = useState(false);
  // Con un juego party abierto, el móvil es su mando: nada nuestro encima.
  const [enParty, setEnParty] = useState(false);
  const [aviso, setAviso] = useState("");
  const [pregunta, setPregunta] = useState<{ texto: string; aceptar: () => void } | null>(null);
  const botonCompleta = useRef<HTMLButtonElement>(null);
  // null: esta tele no permite pantalla completa.
  const [completa, setCompleta] = useState<boolean | null>(null);
  const [enApp, setEnApp] = useState(false);
  const [medida, setMedida] = useState<{ w: number; h: number; e: number } | null>(null);

  useEffect(() => {
    const medir = () => {
      // Los juegos party se adaptan solos a la tele: a su tamaño real, sin ampliar
      const e = enParty ? 1 : innerWidth / ANCHO;
      escala.current = e;
      setMedida({ w: innerWidth / e, h: innerHeight / e, e });
    };
    medir();
    addEventListener("resize", medir);
    return () => removeEventListener("resize", medir);
  }, [enParty]);

  useEffect(() => {
    // La app de tele ya va a pantalla completa.
    if (/GameHubTV/.test(navigator.userAgent)) {
      setEnApp(true);
      return;
    }
    const raiz = document.documentElement as ElementoViejo;
    if (!raiz.requestFullscreen && !raiz.webkitRequestFullscreen) return;
    const mirar = () => setCompleta(enCompleta());
    mirar();
    document.addEventListener("fullscreenchange", mirar);
    document.addEventListener("webkitfullscreenchange", mirar);
    return () => {
      document.removeEventListener("fullscreenchange", mirar);
      document.removeEventListener("webkitfullscreenchange", mirar);
    };
  }, []);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(""), 6000);
    return () => clearTimeout(t);
  }, [aviso]);

  useEffect(() => {
    if (!window.RTCPeerConnection || !window.PointerEvent) {
      setEstado("incompatible");
      return;
    }
    let vivo = true;
    let peer: Peer | null = null;
    let movil: DataConnection | null = null;
    let latido = 0;
    let intentos = 0;
    let espera: ReturnType<typeof setTimeout> | undefined;

    const enviar = (d: DeTele) => {
      if (movil?.open) movil.send(d);
    };
    const raton = new Raton(marco.current!, () => escala.current, {
      campo: (c) => enviar({ t: "campo", ...c }),
      opciones: (o) => enviar({ t: "opciones", ...o }),
      cierra: () => enviar({ t: "cierra" }),
      aviso: setAviso,
      confirmar: (texto, aceptar) => setPregunta({ texto, aceptar }),
    });
    const pintar = () => {
      const c = cursor.current;
      if (!c) return;
      c.style.transform = `translate(${raton.x}px, ${raton.y}px)`;
      c.dataset.pulsable = String(raton.pulsable);
    };
    const desconectar = () => {
      raton.soltar();
      movil = null;
      if (vivo) setEstado("cortado");
    };
    const num = (n: unknown) => (typeof n === "number" && Number.isFinite(n) ? n : 0);

    const recibir = (d: DeMovil) => {
      latido = Date.now();
      switch (d?.t) {
        case "mueve":
          raton.mover(num(d.x) * escala.current, num(d.y) * escala.current);
          return pintar();
        case "rueda":
          return raton.rodar(num(d.y) * escala.current);
        case "abajo":
          if (cursor.current) cursor.current.dataset.abajo = "true";
          return raton.abajo();
        case "arriba":
          if (cursor.current) cursor.current.dataset.abajo = "false";
          return raton.arriba();
        case "clic":
          return raton.clic();
        case "inicio":
          if (marco.current) marco.current.src = "/hub/";
          return enviar({ t: "cierra" });
        case "texto":
          return raton.escribir(String(d.valor).slice(0, 5000));
        case "intro":
          return raton.intro();
        case "opcion":
          return raton.elegir(num(d.i));
        case "p":
          return enviar({ t: "p" });
      }
    };

    // El mismo secreto al recargar la tele: el móvil se vuelve a enganchar solo.
    let secreto = "";
    try {
      secreto = sessionStorage.getItem(GUARDADO) ?? "";
    } catch {}
    if (!esSecreto(secreto)) secreto = nuevoSecreto();

    async function abrir() {
      const [{ Peer: P }, QR] = await Promise.all([import("peerjs"), import("qrcode")]);
      if (!vivo) return;
      try {
        sessionStorage.setItem(GUARDADO, secreto);
      } catch {}
      const p = (peer = new P(idPeer(secreto), opcionesPeer()));
      p.on("open", async () => {
        intentos = 0;
        const url = `${location.origin}/mando/#${secreto}`;
        const img = await QR.toDataURL(url, {
          width: 640,
          margin: 2,
          color: { dark: "#15122b", light: "#ffffff" },
        });
        if (!vivo || p !== peer) return;
        setQr(img);
        setEstado((e) => (e === "conectado" || e === "cortado" ? e : "esperando"));
      });
      p.on("disconnected", () => {
        setTimeout(() => vivo && p === peer && !p.destroyed && p.reconnect(), 1500);
      });
      p.on("error", (e) => {
        if (!vivo || p !== peer || movil?.open) return;
        // Al recargar, el servicio tarda unos segundos en soltar el nombre viejo.
        if (e.type === "unavailable-id" && ++intentos > 6) secreto = nuevoSecreto();
        else if (e.type !== "unavailable-id") setEstado("sin-servicio");
        p.destroy();
        clearTimeout(espera);
        espera = setTimeout(() => void abrir(), 3000);
      });
      p.on("connection", (con) => {
        con.on("open", () => {
          if (movil && movil !== con) {
            const viejo = movil;
            enviar({ t: "sustituido" });
            setTimeout(() => viejo.close(), 300);
            raton.soltar();
          }
          movil = con;
          latido = Date.now();
          enviar({ t: "p" });
          setEstado("conectado");
          setOculto(false);
          pintar();
        });
        con.on("data", (d) => {
          if (con === movil) recibir(d as DeMovil);
        });
        con.on("close", () => {
          if (con === movil) desconectar();
        });
      });
    }
    abrir().catch(() => vivo && setEstado("sin-servicio"));

    // Segunda vía, sin QR: un código corto que solo entrega el secreto.
    let porCodigo: Peer | null = null;
    let creado = 0;
    const cerrarCodigo = () => {
      porCodigo?.destroy();
      porCodigo = null;
      if (vivo) setCodigo("");
    };
    async function abrirCodigo() {
      creado = Date.now();
      const { Peer: P } = await import("peerjs");
      if (!vivo || movil) return;
      const c = nuevoCodigo();
      const p = (porCodigo = new P(idCodigo(c), opcionesPeer()));
      p.on("open", () => {
        if (vivo && p === porCodigo) setCodigo(c);
      });
      p.on("connection", (con) => {
        con.on("open", () => con.send({ t: "secreto", secreto } satisfies DeTele));
      });
      const otro = () => {
        if (p === porCodigo) cerrarCodigo();
      };
      p.on("error", otro);
      p.on("disconnected", otro);
    }
    void abrirCodigo().catch(() => {});

    const vigila = setInterval(() => {
      const w = raton.ventana(); // deja lista cada página nueva del iframe
      try {
        const ruta = sessionStorage.getItem(RUTA_PARTY);
        setEnParty(!!ruta && !!w && w.location.pathname.startsWith(ruta));
      } catch {}
      if (movil) {
        if (porCodigo) cerrarCodigo();
      } else if (porCodigo && Date.now() - creado > CADUCA_CODIGO_MS) cerrarCodigo();
      else if (!porCodigo && Date.now() - creado > 5000) void abrirCodigo().catch(() => {});
      if (movil && Date.now() - latido > SIN_LATIDO_MS) {
        const viejo = movil;
        desconectar();
        viejo.close();
      }
    }, LATIDO_MS / 5);

    return () => {
      vivo = false;
      clearInterval(vigila);
      clearTimeout(espera);
      peer?.destroy();
      porCodigo?.destroy();
    };
  }, []);

  /**
   * El navegador solo la concede con una pulsación real en la tele. Si llega del
   * móvil, deja el botón enfocado para que baste con el botón central del mando.
   */
  async function ponerCompleta() {
    const raiz = document.documentElement as ElementoViejo;
    try {
      if (raiz.requestFullscreen) await raiz.requestFullscreen({ navigationUI: "hide" });
      else raiz.webkitRequestFullscreen?.();
    } catch {
      // Se comprueba abajo, igual que en las teles que no avisan del fallo.
    }
    setTimeout(() => {
      if (enCompleta()) return;
      botonCompleta.current?.focus();
      setAviso("Pulsa el botón central del mando de la tele (el de aceptar) para poner la pantalla completa.");
    }, 500);
  }

  function salir() {
    try {
      sessionStorage.setItem(SIN_TELE, "1");
    } catch {}
    location.href = "/hub/";
  }

  const conectado = estado === "conectado";
  const pequeno = estado === "cortado" || oculto;
  const mensaje = {
    preparando: "Preparando el código…",
    esperando: "Escanea el código con la cámara y mueve el cursor de la tele desde el móvil.",
    conectado: "",
    cortado: "Móvil desconectado. Desbloquéalo o escanea de nuevo.",
    "sin-servicio": "No hay conexión con el servicio de emparejamiento. Lo sigo intentando…",
    incompatible: "El navegador de esta tele no permite conectar el móvil. Usa el mando o un ratón.",
  }[estado];

  return (
    <main className={css.tele}>
      <iframe
        ref={marco}
        src="/hub/"
        title="Hub de Juegos"
        allow="autoplay; fullscreen"
        style={
          medida
            ? { width: medida.w, height: medida.h, transform: `scale(${medida.e})` }
            : undefined
        }
      />

      {!conectado && !(enParty && pequeno) && (
        <section className={pequeno ? css.esquina : css.portada} aria-live="polite">
          <div className={css.tarjeta}>
            {qr && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qr} alt="Código QR para usar el móvil como ratón" />
            )}
            <div>
              {!pequeno && <h1>Usa el móvil como ratón</h1>}
              <p>{mensaje}</p>
              {codigo && (
                <p className={css.codigo}>
                  {pequeno ? "O" : "¿No te funciona? Abre"} <b>gamehub.family/mando</b>{" "}
                  {pequeno ? "→" : "en el móvil y escribe"}{" "}
                  <strong>
                    {codigo.slice(0, 3)} {codigo.slice(3)}
                  </strong>
                </p>
              )}
              {!pequeno && (
                <div className={css.botones}>
                  {completa === false && (
                    <button
                      ref={botonCompleta}
                      type="button"
                      autoFocus
                      onClick={() => void ponerCompleta()}
                    >
                      Pantalla completa
                    </button>
                  )}
                  <button type="button" autoFocus={enApp} onClick={() => setOculto(true)}>
                    Seguir sin móvil
                  </button>
                  {!enApp && (
                    <button type="button" onClick={salir}>
                      Salir del modo tele
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {completa === false && !enParty && (conectado || pequeno) && (
        <button
          ref={botonCompleta}
          type="button"
          className={css.completa}
          onClick={() => void ponerCompleta()}
        >
          Pantalla completa
        </button>
      )}

      {pregunta && (
        <section className={css.pregunta} role="alertdialog" aria-label="Confirmar">
          <div>
            <p>{pregunta.texto}</p>
            <div className={css.botones}>
              <button type="button" onClick={() => setPregunta(null)}>
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  setPregunta(null);
                  pregunta.aceptar();
                }}
              >
                Aceptar
              </button>
            </div>
          </div>
        </section>
      )}

      {aviso && (
        <p className={css.aviso} role="status">
          {aviso}
        </p>
      )}

      <div ref={cursor} className={css.cursor} hidden={!conectado} aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path
            d="M2 2l7.2 18.5 2.6-7.7 7.7-2.6z"
            fill="#fff"
            stroke="#15122b"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </main>
  );
}
