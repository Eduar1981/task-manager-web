// demo.js — Constantes de la demo con cuenta temporal por visitante (iteración 9, aprobado por
// Eduar el 2026-12-28). En un solo lugar, como config/pomodoro.js. Los valores que cambian por
// entorno (si está activa, cuánto dura, los límites) son variables DEMO_* en config/env.js.
//
// PHP: sería un config/demo.php que devuelve un arreglo con estos valores.

import { randomBytes } from "node:crypto";

/** Nombre de toda cuenta demo: el saludo dice «Hola, Visitante». */
export const NOMBRE_DEMO = "Visitante";

/**
 * Dominio de las cuentas demo. `.invalid` está reservado (RFC 2606): nunca recibe correo y nadie
 * puede tener una dirección real ahí. El registro lo rechaza, así ninguna cuenta real lo usa.
 */
export const DOMINIO_DEMO = "demo.invalid";

/** Tareas por cuenta demo, contando las eliminadas: techo de 50 cuentas × 30 tareas. */
export const MAXIMO_TAREAS_DEMO = 30;

/**
 * Correo inventado `demo-<16 caracteres>@demo.invalid`. 10 bytes al azar en hexadecimal son
 * 20 caracteres; se usan 16: 64 bits, sin repetirse en la práctica (el índice UNIQUE lo garantiza igual).
 */
export const correoDemo = () => `demo-${randomBytes(10).toString("hex").slice(0, 16)}@${DOMINIO_DEMO}`;

/**
 * @typedef {{titulo:string, descripcion?:string|null, prioridad:"baja"|"media"|"alta",
 *   inicioEnDias:number, finEnDias?:number|null, completadaHaceDias?:number|null,
 *   pomodoros?: {haceDias:number, hora:string}[]}} TareaDeEjemplo
 * Días relativos a hoy (hora de Colombia): -1 es ayer, 2 es pasado mañana. null = sin fecha.
 */

/**
 * Datos de ejemplo de cada demo (propuesta aprobada el 2026-12-28): 8 tareas y 5 pomodoros
 * completados de 25 min en días anteriores, así «Exportar tiempos» tiene datos desde el principio.
 * Ficticios: ningún nombre, correo ni dato real.
 * @type {readonly TareaDeEjemplo[]}
 */
export const TAREAS_DE_EJEMPLO = Object.freeze([
    { titulo: "Preparar la presentación del proyecto", prioridad: "alta", inicioEnDias: -2, finEnDias: 2,
        descripcion: "Diapositivas con el avance, los riesgos y los próximos pasos." },
    { titulo: "Revisar el presupuesto del mes", prioridad: "alta", inicioEnDias: -5, finEnDias: -1 }, // vencida hace 1 día
    { titulo: "Llamar al proveedor de internet", prioridad: "media", inicioEnDias: 0, finEnDias: 3 },
    { titulo: "Leer el capítulo 3 del curso de Node.js", prioridad: "media", inicioEnDias: -4, finEnDias: 4,
        pomodoros: [{ haceDias: 3, hora: "09:00:00" }, { haceDias: 2, hora: "09:30:00" }, { haceDias: 1, hora: "10:00:00" }] },
    { titulo: "Organizar los archivos del computador", prioridad: "baja", inicioEnDias: 0, finEnDias: 7 },
    { titulo: "Comprar materiales para la oficina", prioridad: "baja", inicioEnDias: 0, finEnDias: null }, // sin fecha fin
    { titulo: "Pagar la factura del agua", prioridad: "media", inicioEnDias: -6, finEnDias: -2, completadaHaceDias: 3 },
    { titulo: "Enviar el informe semanal", prioridad: "alta", inicioEnDias: -3, finEnDias: -1, completadaHaceDias: 1,
        pomodoros: [{ haceDias: 3, hora: "15:00:00" }, { haceDias: 2, hora: "16:00:00" }] },
]);
