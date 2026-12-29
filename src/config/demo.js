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
