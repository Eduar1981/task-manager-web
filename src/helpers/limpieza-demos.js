// limpieza-demos.js — Cada cuánto se borran las cuentas demo vencidas (iteración 9, paso 4, ADR-022).
//
// Solo con DEMO_ACTIVA=true: una vez al arrancar y después cada 15 minutos. La llama server.js;
// app.js no, así que las pruebas (que cargan app.js con supertest) nunca la ponen a correr sola.
//
// Tres cuidados:
//   - No se cruza consigo misma: si una vuelta sigue en curso cuando toca la siguiente, esa se salta.
//   - Nunca detiene el servidor: si falla (1213, sin permiso de DELETE, la base apagada), el modelo
//     ya deshizo todo; aquí se registra en storage/logs/ y se espera la siguiente vuelta.
//   - No impide que el proceso se cierre: el reloj va con unref().
//
// PHP no tiene un proceso que siga vivo entre peticiones: esto sería un cron de Hostinger que
// ejecuta «php limpiar-demos.php» cada 15 minutos. En Node el servidor ya está corriendo, así que
// basta un setInterval dentro del mismo proceso.

import * as Demo from "../models/demo.model.js";
import { env } from "../config/env.js";
import { registrarError } from "./registrar-error.js";
import { fechaHoraColombia } from "./fechas.js";

/** Cada cuánto corre: 15 minutos (aprobado por Eduar el 2026-12-29). */
export const CADA_MS = 15 * 60 * 1000;

/** Lo que va en el log de errores en lugar del método y la ruta de una petición. */
const ORIGEN = Object.freeze({ method: "LIMPIEZA", originalUrl: "cuentas demo vencidas" });

let enCurso = false;

/**
 * Una vuelta de la limpieza. NUNCA lanza un error: lo registra y devuelve `{ error }`.
 * Si ya hay una vuelta en curso, no hace nada y devuelve `{ omitida: true }`.
 * @param {() => Promise<{corte:Date, usuarios:number, tareas:number, sesiones:number}>} [borrar]
 *   en las pruebas se cambia por una que tarda o que falla
 */
export async function limpiarDemosVencidas(borrar = Demo.borrarVencidas) {
    // La revisión y el cambio van juntos, antes de cualquier await: en Node solo corre un código
    // a la vez, así que dos llamadas no pueden pasar las dos por aquí.
    if (enCurso) return { omitida: true };
    enCurso = true;
    try {
        const borrado = await borrar();
        if (borrado.usuarios > 0) {
            const { usuarios, tareas, sesiones } = borrado;
            console.log(`Limpieza de demos: ${usuarios === 1 ? "1 cuenta borrada" : `${usuarios} cuentas borradas`}, con ${tareas} tareas y ${sesiones} pomodoros (vencidas antes de ${fechaHoraColombia(borrado.corte)}).`);
        }
        return borrado;
    } catch (error) {
        await registrarError(error, ORIGEN);
        return { error: error.code ?? "ERROR" };
    } finally {
        enCurso = false;
    }
}

/**
 * Programa la limpieza: una vuelta ya y después cada `cadaMs`. Con la demo apagada no hace nada.
 * @param {{activa?: boolean, cadaMs?: number, limpiar?: () => Promise<unknown>}} [opciones]
 *   los valores por defecto son los de producción; las pruebas cambian `limpiar`
 * @returns {(() => Promise<void>) | null} una función para detenerla, o null si la demo está apagada.
 *   La promesa termina cuando acaba la vuelta que estuviera en curso: así el cierre ordenado
 *   (helpers/cierre.js) no cierra la base en medio de una transacción.
 */
export function programarLimpiezaDemos({ activa = env.demo.activa, cadaMs = CADA_MS, limpiar = limpiarDemosVencidas } = {}) {
    if (!activa) return null;
    let vuelta = null;
    const correr = () => {
        // limpiar() nunca lanza (lo registra); el catch es por si una prueba pasa otra que sí.
        vuelta = Promise.resolve(limpiar()).catch(() => {});
    };
    correr();
    const reloj = setInterval(correr, cadaMs);
    // Sin unref(), este reloj solo bastaría para mantener vivo el proceso aunque el servidor ya
    // hubiera cerrado. Con unref() el proceso termina cuando no le queda nada más que hacer.
    reloj.unref();
    return async () => {
        clearInterval(reloj);
        await vuelta;
    };
}
