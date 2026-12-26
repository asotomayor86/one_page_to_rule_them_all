/**
 * Ratón simulado de la pantalla de tele. Una web no puede mover el cursor del
 * sistema, así que lleva su propia posición y lanza los eventos de ratón y de
 * puntero sobre lo que haya debajo: la propia pantalla /tv o el hub y los juegos,
 * que van en un iframe del mismo dominio.
 */
type Ventana = Window & typeof globalThis;
type Punto = { win: Ventana; el: Element; x: number; y: number };
type Campo = HTMLInputElement | HTMLTextAreaElement;

export type AvisosRaton = {
  campo: (c: { valor: string; tipo: string; nombre: string }) => void;
  opciones: (o: { nombre: string; lista: string[]; actual: number }) => void;
  cierra: () => void;
  aviso: (texto: string) => void;
  confirmar: (texto: string, aceptar: () => void) => void;
};

const ID_PUNTERO = 7001;
const DE_TEXTO = /^(text|email|password|search|url|tel|number|date|time|datetime-local|month|week)$/;
const ENFOCABLE =
  "input,textarea,select,button,a[href],[tabindex],[contenteditable='true']";

function ponerValor(el: Campo | HTMLSelectElement, valor: string) {
  // El setter nativo, para que React se entere del cambio.
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value")?.set?.call(el, valor);
  const E = (el.ownerDocument.defaultView as Ventana).Event;
  el.dispatchEvent(new E("input", { bubbles: true }));
  el.dispatchEvent(new E("change", { bubbles: true }));
}

function nombreDe(el: Element): string {
  const e = el as HTMLInputElement;
  return (
    e.labels?.[0]?.textContent ||
    e.getAttribute("aria-label") ||
    e.placeholder ||
    ""
  )
    .trim()
    .slice(0, 60);
}

export class Raton {
  /** Posición en píxeles de la pantalla de la tele. */
  x = innerWidth / 2;
  y = innerHeight / 2;

  private sobre: Element | null = null;
  private pulsado: Element | null = null;
  private capturado: Element | null = null;
  private campo: Campo | null = null;
  private lista: HTMLSelectElement | null = null;
  private ultimo: Element | null = null;
  private aceptado = false;
  private preparadas = new WeakSet<Document>();

  constructor(
    private marco: HTMLIFrameElement,
    private escala: () => number,
    private avisos: AvisosRaton,
  ) {}

  /** Ventana del iframe, o null si ha acabado en otro dominio. */
  ventana(): Ventana | null {
    try {
      const w = this.marco.contentWindow as Ventana | null;
      if (!w?.document) return null;
      this.preparar(w);
      return w;
    } catch {
      return null;
    }
  }

  private preparar(w: Ventana) {
    if (this.preparadas.has(w.document)) return;
    this.preparadas.add(w.document);

    // Los avisos del navegador bloquean la página y el móvil no puede pulsarlos:
    // se enseñan en la pantalla de la tele. confirm() responde que no y, si se
    // acepta, se repite la pulsación que lo abrió.
    w.alert = (m?: unknown) => this.avisos.aviso(String(m ?? ""));
    w.confirm = (m?: string) => {
      if (this.aceptado) {
        this.aceptado = false;
        return true;
      }
      const el = this.ultimo;
      this.avisos.confirmar(m ?? "", () => {
        if (!el?.isConnected) return;
        this.aceptado = true;
        (el as HTMLElement).click?.();
        this.aceptado = false;
      });
      return false;
    };
    const abrir = (url: string) => {
      const u = new URL(url, w.location.href);
      if (u.origin === location.origin) w.location.href = u.href;
      else this.avisos.aviso("Ese enlace sale del hub. Ábrelo desde el móvil.");
    };
    w.open = (url?: string | URL) => {
      if (url) abrir(String(url));
      return null;
    };
    w.document.addEventListener(
      "click",
      (e) => {
        this.ultimo = e.target as Element;
        const a = (e.target as Element).closest?.("a[href]") as HTMLAnchorElement | null;
        if (!a) return;
        const u = new URL(a.href, w.location.href);
        if (a.target === "_blank" || (/^http/.test(u.protocol) && u.origin !== location.origin)) {
          e.preventDefault();
          abrir(u.href);
        }
      },
      true,
    );

    // Capturar un puntero que el navegador no conoce da error: se lleva aquí.
    const P = w.Element.prototype;
    const { setPointerCapture, releasePointerCapture, hasPointerCapture } = P;
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const raton = this;
    P.setPointerCapture = function (id) {
      if (id === ID_PUNTERO) raton.capturado = this;
      else setPointerCapture.call(this, id);
    };
    P.releasePointerCapture = function (id) {
      if (id !== ID_PUNTERO) releasePointerCapture.call(this, id);
      else if (raton.capturado === this) raton.capturado = null;
    };
    P.hasPointerCapture = function (id) {
      return id === ID_PUNTERO ? raton.capturado === this : hasPointerCapture.call(this, id);
    };
  }

  private punto(): Punto | null {
    const el = document.elementFromPoint(this.x, this.y);
    if (!el) return null;
    if (el !== this.marco) return { win: window as Ventana, el, x: this.x, y: this.y };
    const win = this.ventana();
    const x = this.x / this.escala();
    const y = this.y / this.escala();
    const dentro = win?.document.elementFromPoint(x, y);
    return win && dentro ? { win, el: dentro, x, y } : null;
  }

  private lanzar(p: Punto, el: Element, tipos: string[], mas: PointerEventInit = {}) {
    let sigue = true;
    for (const tipo of tipos) {
      const datos: PointerEventInit = {
        bubbles: true,
        cancelable: true,
        composed: true,
        view: p.win,
        clientX: p.x,
        clientY: p.y,
        screenX: p.x,
        screenY: p.y,
        button: 0,
        buttons: this.pulsado ? 1 : 0,
        ...mas,
      };
      const ev = tipo.startsWith("pointer")
        ? new p.win.PointerEvent(tipo, {
            ...datos,
            pointerId: ID_PUNTERO,
            pointerType: "mouse",
            isPrimary: true,
          })
        : new p.win.MouseEvent(tipo, datos);
      sigue = el.dispatchEvent(ev) && sigue;
    }
    return sigue;
  }

  /** ¿Lo que hay bajo el cursor se puede pulsar? (para dibujarlo distinto) */
  get pulsable() {
    return !!this.sobre?.closest("a[href],button,input,select,textarea,label,summary,[role='button']");
  }

  mover(dx: number, dy: number) {
    this.x = Math.min(innerWidth - 1, Math.max(0, this.x + dx));
    this.y = Math.min(innerHeight - 1, Math.max(0, this.y + dy));
    const p = this.punto();
    if (!p) return;
    if (p.el !== this.sobre) {
      if (this.sobre?.isConnected && this.sobre.ownerDocument === p.el.ownerDocument)
        this.lanzar(p, this.sobre, ["pointerout", "mouseout"], { relatedTarget: p.el });
      this.lanzar(p, p.el, ["pointerover", "mouseover"], { relatedTarget: this.sobre });
      this.sobre = p.el;
    }
    const destino = this.capturado?.isConnected ? this.capturado : p.el;
    this.lanzar(p, destino, ["pointermove", "mousemove"], {
      movementX: dx / this.escala(),
      movementY: dy / this.escala(),
      button: -1,
    });
    this.deslizador(p);
  }

  /** <input type="range">: el navegador no lo mueve con eventos simulados. */
  private deslizador(p: Punto) {
    const r = this.pulsado as HTMLInputElement | null;
    if (r?.tagName !== "INPUT" || r.type !== "range" || r.disabled) return;
    const caja = r.getBoundingClientRect();
    const min = Number(r.min || 0);
    const max = Number(r.max || 100);
    const parte = Math.min(1, Math.max(0, (p.x - caja.left) / caja.width));
    ponerValor(r, String(min + parte * (max - min)));
  }

  abajo() {
    if (this.pulsado) return;
    const p = this.punto();
    if (!p) return;
    this.pulsado = p.el;
    const sigue = this.lanzar(p, p.el, ["pointerdown", "mousedown"], { buttons: 1 });
    if (sigue && p.el.tagName !== "SELECT") {
      const f = p.el.closest<HTMLElement>(ENFOCABLE);
      if (f) f.focus({ preventScroll: true });
      else (p.win.document.activeElement as HTMLElement | null)?.blur?.();
    }
    this.deslizador(p);
  }

  arriba() {
    const inicio = this.pulsado;
    if (!inicio) return;
    this.pulsado = null;
    const p = this.punto();
    const fin = p ?? { win: window as Ventana, el: inicio, x: 0, y: 0 };
    const destino = this.capturado?.isConnected ? this.capturado : fin.el;
    this.lanzar(fin, destino, ["pointerup", "mouseup"]);
    this.capturado = null;
    if (!p) return;
    // Como el navegador: el clic va al antecesor común de donde se pulsó y soltó.
    let el: Element | null = inicio;
    while (el && !el.contains(p.el)) el = el.parentElement;
    if (!el?.isConnected || el.closest(":disabled")) return;
    this.lanzar(p, el, ["click"], { detail: 1 });
    this.trasClic(el);
  }

  clic() {
    this.abajo();
    this.arriba();
  }

  /** Campos de texto y desplegables se rellenan desde el móvil. */
  private trasClic(el: Element) {
    this.campo = null;
    this.lista = null;
    const control = el.closest("label")?.control ?? el;
    const s = control.closest<HTMLSelectElement>("select");
    if (s && !s.disabled) {
      this.lista = s;
      this.avisos.opciones({
        nombre: nombreDe(s),
        lista: Array.from(s.options, (o) => o.text),
        actual: s.selectedIndex,
      });
      return;
    }
    const c = control as Campo;
    const texto =
      c.tagName === "TEXTAREA" || (c.tagName === "INPUT" && DE_TEXTO.test(c.type));
    if (texto && !c.disabled && !c.readOnly) {
      this.campo = c;
      this.avisos.campo({ valor: c.value, tipo: c.type, nombre: nombreDe(c) });
    } else this.avisos.cierra();
  }

  escribir(valor: string) {
    if (this.campo?.isConnected) ponerValor(this.campo, valor);
  }

  intro() {
    const c = this.campo;
    if (!c?.isConnected) return;
    const K = (c.ownerDocument.defaultView as Ventana).KeyboardEvent;
    const tecla = { key: "Enter", code: "Enter", keyCode: 13, bubbles: true, cancelable: true };
    const sigue = c.dispatchEvent(new K("keydown", tecla));
    c.dispatchEvent(new K("keyup", tecla));
    if (sigue && c.tagName === "INPUT") c.form?.requestSubmit();
  }

  elegir(i: number) {
    const s = this.lista;
    const o = s?.options[i];
    if (s?.isConnected && o && !o.disabled) ponerValor(s, o.value);
  }

  rodar(dy: number) {
    const p = this.punto();
    if (!p) return;
    const y = dy / this.escala();
    const rueda = new p.win.WheelEvent("wheel", {
      bubbles: true,
      cancelable: true,
      composed: true,
      view: p.win,
      clientX: p.x,
      clientY: p.y,
      deltaY: y,
    });
    if (!p.el.dispatchEvent(rueda)) return;
    for (let e: Element | null = p.el; e; e = e.parentElement) {
      if (e === p.win.document.body || e === p.win.document.documentElement) break;
      const cabe = y > 0 ? e.scrollTop + e.clientHeight < e.scrollHeight - 1 : e.scrollTop > 0;
      if (cabe && /auto|scroll/.test(p.win.getComputedStyle(e).overflowY)) {
        e.scrollTop += y;
        return;
      }
    }
    p.win.scrollBy(0, y);
  }

  /** El móvil se ha ido a medias: suelta lo que tuviera cogido. */
  soltar() {
    if (this.pulsado) {
      const p = this.punto();
      if (p) this.lanzar(p, this.capturado ?? p.el, ["pointercancel", "pointerup", "mouseup"]);
    }
    this.pulsado = null;
    this.capturado = null;
  }
}
