/** Mensajes de invitación a un juego, listos para pegar en WhatsApp. */

/** Dirección que abre la familia (no la del despliegue desde el que se copia). */
const WEB = "https://gamehub.family";

export type JuegoInvitable = {
  slug: string;
  name: string;
  description: string | null;
};

/** Presentación propia de cada juego; si no la hay, se usa su descripción. */
const PRESENTACIONES: Record<string, string> = {
  travelcraft: `Es un juego pensado para los más jóvenes de la familia, que mezcla personajes, pintura y complementos con geografía, lectura comprensiva y memorización.

🎨 Pintas a tu personaje y le pones complementos
🌍 Giras la bola del mundo y viajas a una ciudad
📖 Lees un texto corto y respondes a una pregunta
📸 Si aciertas, te llevas un selfie con el monumento

¡Hay 32 países y 96 fotos por conseguir!`,
  cronos: `Es un duelo de cartas por turnos en el que mezclas Pasado, Presente y Futuro para llegar antes que tu rival a 35 puntos de Cronos.

⏳ Encadenas épocas para sumar más
💥 Si llegas a 25 de Paradoja, colapsas y pierdes
🤖 Juegas contra cinco bots o contra alguien de la familia`,
};

export function textoInvitacion(
  juego: JuegoInvitable,
  usuario: { nombre: string; email: string },
): string {
  const presentacion = PRESENTACIONES[juego.slug] ?? juego.description?.trim();
  return [
    `¡Hola, ${usuario.nombre}! 👋 ${juego.slug in PRESENTACIONES ? "Hay un juego nuevo en nuestro GameHub y te invito a probarlo" : "Te invito a probar un juego de nuestro GameHub"}: *${juego.name}*`,
    presentacion,
    `*Para jugar*\n1. Entra en ${WEB}\n2. Tu email de acceso es: ${usuario.email}\n3. Pulsa en *${juego.name}* y a jugar`,
    `¿No te acuerdas de la contraseña? Pon tu email aquí y te llegará un correo para crear una nueva:\n${WEB}/recuperar`,
  ]
    .filter(Boolean)
    .join("\n\n");
}
