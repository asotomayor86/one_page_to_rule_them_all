import { BOTS } from "@/lib/bots";

/** Presentación breve de cada bot en la portada. */
const FICHAS: Record<
  (typeof BOTS)[number]["id"],
  { descripcion: string; color: string }
> = {
  "bot-mochibot": {
    descripcion: "Medio dormido y despistado. Ideal para aprender.",
    color: "#f5a3c3",
  },
  "bot-ziggybot": {
    descripcion: "Primero mueve y luego piensa. El error acaba llegando.",
    color: "#f5c451",
  },
  "bot-suribot": {
    descripcion: "Observa, mide y anota. Se acabaron los regalos.",
    color: "#5fd6d3",
  },
  "bot-freyabot": {
    descripcion: "Serena e implacable. Te aprieta jugada a jugada.",
    color: "#9db9ff",
  },
  "bot-ragnarbot": {
    descripcion: "No conoce la piedad. Ganarle da para presumir.",
    color: "#ff8f7d",
  },
};

export const FICHAS_BOTS = BOTS.map((b, i) => ({
  ...b,
  ...FICHAS[b.id],
  nivel: i + 1,
  imagen: `/bots/${b.id.replace("bot-", "")}.svg`,
}));
