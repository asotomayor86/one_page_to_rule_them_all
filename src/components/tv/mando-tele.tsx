"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { DataConnection, Peer } from "peerjs";
import {
  esSecreto,
  idCodigo,
  idPeer,
  LARGO_CODIGO,
  limpiarCodigo,
  LATIDO_MS,
  opcionesPeer,
  SIN_LATIDO_MS,
  type DeMovil,
  type DeTele,
} from "@/lib/tv/enlace";
import css from "./tv.module.css";

type Estado = "conectando" | "conectado" | "sin-codigo" | "sustituido";
type Campo = Extract<DeTele, { t: "campo" }>;
type Opciones = Extract<DeTele, { t: "opciones" }>;

const VELOCIDADES = [1.1, 1.8, 2.8];
const GUARDADA = "gamehub-velocidad";

export function MandoTele() {
  const con = useRef<DataConnection | null>(null);
  const [estado, setEstado] = useState<Estado>("conectando");
  const [detalle, setDetalle] = useState("");
  const [intento, setIntento] = useState(0);
  const [campo, setCampo] = useState<Campo | null>(null);
  const [opciones, setOpciones] = useState<Opciones | null>(null);
  const [velocidad, setVelocidad] = useState(1);

  // Dedos sobre el panel y movimiento pendiente de enviar (uno por fotograma).
  const dedos = useRef(new Map<number, { x: number; y: number }>());
  const gesto = useRef({ inicio: 0, x: 0, y: 0, movido: false, dedos: 0 });
  const pendiente = useRef({ x: 0, y: 0, rueda: 0, id: 0 });

  const enviar = (d: DeMovil) => {
    if (con.current?.open) con.current.send(d);
  };

  useEffect(() => {
    try {
      const v = Number(localStorage.getItem(GUARDADA) ?? 1);
      if (VELOCIDADES[v]) setVelocidad(v);
    } catch {}
  }, []);

  useEffect(() => {
    const secreto = location.hash.slice(1);
    if (!esSecreto(secreto)) {
      setEstado("sin-codigo");
      return;
    }
    let vivo = true;
    let peer: Peer | null = null;
    let latido = 0;
    let reintento: ReturnType<typeof setTimeout> | undefined;
    let bloqueo: { release: () => Promise<void> } | null = null;

    const encendida = async () => {
      try {
        bloqueo = (await navigator.wakeLock?.request("screen")) ?? null;
      } catch {}
    };
    const fallo = (p: Peer | null, texto: string) => {
      if (!vivo || p !== peer) return;
      con.current = null;
      peer?.destroy();
      peer = null;
      setEstado("conectando");
      setDetalle(texto);
      setCampo(null);
      setOpciones(null);
      clearTimeout(reintento);
      reintento = setTimeout(() => void conectar(), 2000);
    };
    async function conectar() {
      clearTimeout(reintento);
      const { Peer: P } = await import("peerjs");
      if (!vivo) return;
      peer?.destroy();
      const p = (peer = new P(opcionesPeer()));
      reintento = setTimeout(
        () => fallo(p, "La tele no responde. Comprueba que los dos estáis en la misma wifi."),
        12000,
      );
      p.on("error", (e) =>
        fallo(
          p,
          e.type === "peer-unavailable"
            ? "No encuentro la tele. Si ha cambiado el código, escanéalo otra vez."
            : "No se ha podido conectar. Lo sigo intentando…",
        ),
      );
      p.on("open", () => {
        const c = p.connect(idPeer(secreto), { reliable: true });
        c.on("open", () => {
          if (p === peer) con.current = c;
        });
        c.on("close", () => fallo(p, "Se ha cortado la conexión."));
        c.on("data", (bruto) => {
          if (p !== peer) return;
          const d = bruto as DeTele;
          latido = Date.now();
          clearTimeout(reintento);
          setEstado("conectado");
          if (d.t === "sustituido") {
            vivo = false;
            con.current = null;
            setEstado("sustituido");
            p.destroy();
          }
          if (d.t === "campo" || d.t === "opciones" || d.t === "cierra") {
            setCampo(d.t === "campo" ? d : null);
            setOpciones(d.t === "opciones" ? d : null);
          }
        });
      });
    }
    const pulso = setInterval(() => {
      if (!con.current) return;
      if (Date.now() - latido > SIN_LATIDO_MS) fallo(peer, "Se ha cortado la conexión.");
      else enviar({ t: "p" });
    }, LATIDO_MS);
    const visible = () => {
      if (document.visibilityState !== "visible" || !vivo) return;
      void encendida();
      if (!con.current?.open) void conectar();
      else latido = Date.now() - SIN_LATIDO_MS + LATIDO_MS * 2; // comprueba ya
    };
    document.addEventListener("visibilitychange", visible);
    void encendida();
    void conectar();
    return () => {
      vivo = false;
      clearInterval(pulso);
      clearTimeout(reintento);
      document.removeEventListener("visibilitychange", visible);
      peer?.destroy();
      void bloqueo?.release().catch(() => {});
    };
  }, [intento]);

  // Entrar con el código corto: pide el secreto a la tele y sigue como con el QR.
  const [codigo, setCodigo] = useState("");
  const [buscando, setBuscando] = useState(false);
  const [fallo, setFallo] = useState("");
  async function entrarConCodigo() {
    setBuscando(true);
    setFallo("");
    const { Peer: P } = await import("peerjs");
    const p = new P(opcionesPeer());
    let fin = false;
    const acabar = (texto: string) => {
      if (fin) return;
      fin = true;
      clearTimeout(limite);
      setTimeout(() => p.destroy(), 200);
      setBuscando(false);
      setFallo(texto);
    };
    const limite = setTimeout(
      () => acabar("La tele no responde. Comprueba que los dos estáis en la misma wifi."),
      12000,
    );
    p.on("error", (e) =>
      acabar(
        e.type === "peer-unavailable"
          ? "No encuentro ese código. Mira en la tele si ha cambiado."
          : "No se ha podido conectar. Vuelve a intentarlo.",
      ),
    );
    p.on("open", () => {
      p.connect(idCodigo(codigo), { reliable: true }).on("data", (d) => {
        const m = d as DeTele;
        if (m?.t !== "secreto" || !esSecreto(m.secreto)) return;
        history.replaceState(null, "", `#${m.secreto}`);
        acabar("");
        setEstado("conectando");
        setIntento((n) => n + 1);
      });
    });
  }

  function acumular(x: number, y: number, rueda: number) {
    const p = pendiente.current;
    p.x += x;
    p.y += y;
    p.rueda += rueda;
    if (p.id) return;
    p.id = requestAnimationFrame(volcar);
  }
  function volcar() {
    const p = pendiente.current;
    if (p.id) cancelAnimationFrame(p.id);
    if (p.x || p.y) enviar({ t: "mueve", x: p.x, y: p.y });
    if (p.rueda) enviar({ t: "rueda", y: p.rueda });
    pendiente.current = { x: 0, y: 0, rueda: 0, id: 0 };
  }

  function tocar(e: PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    if (dedos.current.size === 0)
      gesto.current = { inicio: Date.now(), x: e.clientX, y: e.clientY, movido: false, dedos: 0 };
    dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    gesto.current.dedos = Math.max(gesto.current.dedos, dedos.current.size);
  }
  function arrastrar(e: PointerEvent<HTMLDivElement>) {
    const d = dedos.current.get(e.pointerId);
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    d.x = e.clientX;
    d.y = e.clientY;
    const largo = Math.hypot(dx, dy);
    const g = gesto.current;
    // Un gesto o mueve el cursor o pulsa, nunca las dos cosas.
    if (Math.hypot(e.clientX - g.x, e.clientY - g.y) > 5) g.movido = true;
    if (g.dedos > 1) acumular(0, 0, (-dy * 3) / dedos.current.size);
    else if (g.movido) {
      // Despacio, precisión; deprisa, cruza la pantalla de un gesto.
      const k = VELOCIDADES[velocidad] * (1 + Math.min(largo / 14, 1.6));
      acumular(dx * k, dy * k, 0);
    }
  }
  function levantar(e: PointerEvent<HTMLDivElement>) {
    if (!dedos.current.delete(e.pointerId) || dedos.current.size) return;
    const g = gesto.current;
    if (e.type === "pointerup" && g.dedos === 1 && !g.movido && Date.now() - g.inicio < 300) {
      volcar();
      enviar({ t: "clic" });
      navigator.vibrate?.(12);
    }
  }
  function boton(abajo: boolean) {
    volcar();
    enviar({ t: abajo ? "abajo" : "arriba" });
    if (abajo) navigator.vibrate?.(12);
  }

  if (estado !== "conectado") {
    return (
      <main className={css.mensaje}>
        <h1>
          {estado === "conectando"
            ? "Conectando con la tele…"
            : estado === "sustituido"
              ? "Otro móvil maneja ahora la tele"
              : "Conecta con la tele"}
        </h1>
        <p>
          {estado === "conectando"
            ? detalle
            : estado === "sustituido"
              ? "Puedes recuperar el control cuando quieras."
              : "Escribe el código que aparece en la tele, debajo de «Usa el móvil como ratón»."}
        </p>
        {estado === "sin-codigo" && (
          <form
            className={css.entrada}
            onSubmit={(e) => {
              e.preventDefault();
              if (codigo.length === LARGO_CODIGO && !buscando) void entrarConCodigo();
            }}
          >
            <input
              aria-label="Código de la tele"
              value={codigo}
              onChange={(e) => setCodigo(limpiarCodigo(e.target.value))}
              autoFocus
              autoComplete="off"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="go"
              placeholder="ABC234"
            />
            <button type="submit" disabled={codigo.length < LARGO_CODIGO || buscando}>
              {buscando ? "Conectando…" : "Conectar"}
            </button>
            <p role="alert">{fallo}</p>
          </form>
        )}
        {estado === "sustituido" && (
          <button
            type="button"
            onClick={() => {
              setEstado("conectando");
              setIntento((n) => n + 1);
            }}
          >
            Manejar desde aquí
          </button>
        )}
      </main>
    );
  }

  return (
    <main className={css.mando}>
      <header>
        <span>Tele conectada</span>
        <button
          type="button"
          onClick={() => {
            const v = (velocidad + 1) % VELOCIDADES.length;
            setVelocidad(v);
            try {
              localStorage.setItem(GUARDADA, String(v));
            } catch {}
          }}
        >
          Cursor {["lento", "normal", "rápido"][velocidad]}
        </button>
        <button type="button" onClick={() => enviar({ t: "inicio" })}>
          Inicio
        </button>
      </header>

      {campo && (
        <form
          className={css.hoja}
          onSubmit={(e) => {
            e.preventDefault();
            enviar({ t: "intro" });
            setCampo(null);
          }}
        >
          <label htmlFor="mando-texto">{campo.nombre || "Escribe en la tele"}</label>
          <div>
            <input
              id="mando-texto"
              autoFocus
              type={campo.tipo === "textarea" ? "text" : campo.tipo}
              value={campo.valor}
              autoCapitalize="none"
              autoComplete={campo.tipo === "password" ? "current-password" : campo.tipo === "email" ? "username" : "off"}
              onChange={(e) => {
                setCampo({ ...campo, valor: e.target.value });
                enviar({ t: "texto", valor: e.target.value });
              }}
            />
            <button type="submit">Intro</button>
            <button type="button" onClick={() => setCampo(null)}>
              Cerrar
            </button>
          </div>
        </form>
      )}

      {opciones && (
        <section className={css.hoja} aria-label={opciones.nombre || "Elige una opción"}>
          <p>{opciones.nombre || "Elige una opción"}</p>
          <ul>
            {opciones.lista.map((texto, i) => (
              <li key={i}>
                <button
                  type="button"
                  aria-pressed={i === opciones.actual}
                  onClick={() => {
                    enviar({ t: "opcion", i });
                    setOpciones(null);
                  }}
                >
                  {texto}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div
        className={css.panel}
        role="application"
        aria-label="Panel táctil"
        onPointerDown={tocar}
        onPointerMove={arrastrar}
        onPointerUp={levantar}
        onPointerCancel={levantar}
        onContextMenu={(e) => e.preventDefault()}
      >
        <p>
          Desliza un dedo para mover
          <br />
          Toca para pulsar
          <br />
          Dos dedos para subir y bajar
        </p>
      </div>
      <button
        type="button"
        className={css.pulsar}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          boton(true);
        }}
        onPointerUp={() => boton(false)}
        onPointerCancel={() => boton(false)}
        onContextMenu={(e) => e.preventDefault()}
      >
        Pulsar
        <small>Mantén y mueve en el panel para arrastrar</small>
      </button>
    </main>
  );
}
