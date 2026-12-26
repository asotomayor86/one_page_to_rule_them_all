import { BOTS } from "@/lib/bots";

/**
 * Presentación de cada bot en /bots. Los datos de juego salen de la
 * configuración de cada juego: `lib/niveles.ts` (ajedrez) y `lib/config.js`
 * (cronos). Si cambian allí, hay que cambiarlos aquí.
 */
type Ficha = {
  lema: string;
  caracter: string;
  ajedrez: string;
  cronos: string;
  color: string;
};

const FICHAS: Record<(typeof BOTS)[number]["id"], Ficha> = {
  "bot-mochibot": {
    lema: "¿Me tocaba a mí?",
    caracter:
      "Llega a la partida medio dormido y con un ojo en otra parte. Es el rival ideal para aprender: te deja tiempo, espacio y alguna que otra pieza.",
    ajedrez: "Mueve al azar en 6 de cada 10 jugadas.",
    cronos: "Juega al azar en más de 8 de cada 10 turnos.",
    color: "#f5a3c3",
  },
  "bot-ziggybot": {
    lema: "Primero muevo, luego pienso.",
    caracter:
      "Pura chispa y poca paciencia. Alterna buenas ideas con impulsos que ni él sabe explicar. Si aguantas el primer arreón, el error acaba llegando.",
    ajedrez: "Una de cada cuatro jugadas es un impulso al azar.",
    cronos: "Juega con sentido, salvo algún arrebato.",
    color: "#f5c451",
  },
  "bot-suribot": {
    lema: "Lo tengo todo apuntado.",
    caracter:
      "Observa, mide y anota. No busca el golpe brillante: espera a que te equivoques tú. Con Suribot se acaban los regalos.",
    ajedrez: "No juega al azar y no regala piezas fácilmente.",
    cronos: "Busca sinergias y vigila su Paradoja, con algún despiste.",
    color: "#5fd6d3",
  },
  "bot-freyabot": {
    lema: "Tu error ya estaba en mis planes.",
    caracter:
      "Serena, elegante e implacable. No levanta la voz ni pierde el hilo, y te aprieta jugada a jugada hasta que no queda una buena.",
    ajedrez: "Calcula con mucha más profundidad. Exige jugar con cuidado.",
    cronos: "Evalúa toda su mano y presiona tu Paradoja.",
    color: "#9db9ff",
  },
  "bot-ragnarbot": {
    lema: "Que empiece la batalla.",
    caracter:
      "El último de la lista y el primero en atacar. No conoce la piedad ni los días malos. Ganarle una partida da para presumir hasta el verano.",
    ajedrez: "El motor Stockfish, sin frenos.",
    cronos:
      "Simula cientos de finales antes de cada jugada y sale con 3 Cronos de ventaja.",
    color: "#ff8f7d",
  },
};

export const FICHAS_BOTS = BOTS.map((b, i) => ({
  ...b,
  ...FICHAS[b.id],
  nivel: i + 1,
  imagen: `/bots/${b.id.replace("bot-", "")}.svg`,
}));
