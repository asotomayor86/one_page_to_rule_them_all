import type { CSSProperties } from "react";
import { FICHAS_BOTS } from "@/lib/fichas-bots";

const NIVELES = [1, 2, 3, 4, 5];

/** Las cinco fichas, de más fácil a más difícil. */
export function PresentacionBots({
  ajedrez,
  cronos,
}: {
  ajedrez: boolean;
  cronos: boolean;
}) {
  return (
    <>
      <ol className="bots-lista">
        {FICHAS_BOTS.map((b) => (
          <li
            key={b.id}
            className="bot-ficha glass"
            style={{ "--bot": b.color } as CSSProperties}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={b.imagen} alt={`Retrato de ${b.nombre}`} width={400} height={400} />
            <div>
              <h3>{b.nombre}</h3>
              <p className="bot-nivel">
                <span aria-hidden="true">
                  {NIVELES.map((n) => (
                    <i key={n} data-on={n <= b.nivel || undefined} />
                  ))}
                </span>
                Nivel {b.nivel} de 5
              </p>
              <p className="bot-lema">«{b.lema}»</p>
              <p>{b.caracter}</p>
              <dl>
                <dt>Ajedrez</dt>
                <dd>{b.ajedrez}</dd>
                <dt>Cronos</dt>
                <dd>{b.cronos}</dd>
              </dl>
            </div>
          </li>
        ))}
      </ol>
      {(ajedrez || cronos) && (
        <div className="bots-retar">
          {/* <a> y no <Link>: cada juego es otra app, servida por un rewrite. */}
          {ajedrez && <a href="/ajedrez/bot">Retarlos al ajedrez</a>}
          {cronos && <a href="/cronos/?bot=1">Retarlos a Cronos</a>}
        </div>
      )}
    </>
  );
}
