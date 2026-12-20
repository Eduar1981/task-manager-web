// saludo.js — Saludo según la hora: "Hola, Eduar, buenos días." (refinamiento de la etapa 7).
//
// La hora es la de Colombia, como el resto de la app (fechas.js): así el saludo no
// depende de la zona horaria que tenga configurada el computador ni el servidor.
// La hora no se muestra: solo decide el saludo.

import { horaColombia } from "./fechas.js";

// Cortes de uso común en Colombia. Una tabla en vez de varios if: se lee y se cambia en un solo lugar.
const FRANJAS = [
    { desde: 5, texto: "buenos días" },     // 5:00 a 11:59
    { desde: 12, texto: "buenas tardes" },  // 12:00 a 18:59
    { desde: 19, texto: "buenas noches" },  // 19:00 a 4:59 (la madrugada sigue siendo "noche")
];

/** Saludo de la franja a la que pertenece la hora (0 a 23). */
export function saludoDeLaHora(hora) {
    const franja = [...FRANJAS].reverse().find((f) => hora >= f.desde);
    return (franja ?? FRANJAS.at(-1)).texto; // de 0:00 a 4:59 ninguna cumple: es de noche
}

/** "Hola, Eduar, buenos días." Sin nombre (no debería pasar): "Hola, buenos días." */
export function saludar(nombre, hora = horaColombia()) {
    const quien = nombre?.trim() ? `, ${nombre.trim()}` : "";
    return `Hola${quien}, ${saludoDeLaHora(hora)}.`;
}
