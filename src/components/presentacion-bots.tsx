import type { CSSProperties } from "react";
import { FICHAS_BOTS } from "@/lib/fichas-bots";

const NIVELES = [1, 2, 3, 4, 5];

/** Franja compacta con los cinco bots, de más fácil a más difícil. */
export function PresentacionBots() {
  return (
    <ol className="bots-lista glass">
      {FICHAS_BOTS.map((b) => (
        <li key={b.id} style={{ "--bot": b.color } as CSSProperties}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={b.imagen} alt="" width={44} height={44} />
          <div>
            <div className="bot-nombre">
              <strong>{b.nombre}</strong>
              <span className="bot-nivel" role="img" aria-label={`Nivel ${b.nivel} de 5`}>
                {NIVELES.map((n) => (
                  <i key={n} data-on={n <= b.nivel || undefined} />
                ))}
              </span>
            </div>
            <p>{b.descripcion}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
