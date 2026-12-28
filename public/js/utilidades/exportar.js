// exportar.js — Lógica pura del modal «Exportar tiempos» (iteración 11, paso 4; RF-46, RF-47;
// guía §5 «Exportar tiempos»). No toca la página: se prueba en Node (tests/frontend-exportar.test.js).
//
// Las reglas del rango son LAS MISMAS del servidor (src/validators/pomodoro.validator.js),
// con los mismos textos: así el navegador avisa mientras se escribe y el servidor nunca
// dice algo distinto si alguien se salta el navegador.

import { esFechaValida } from "./fechas.js";

export const MAX_DIAS_RANGO = 366;

/** Del 1 del mes a hoy (guía §5): `hoy` es "AAAA-MM-DD" de Colombia. */
export function rangoPorDefecto(hoy) {
    return { desde: `${hoy.slice(0, 8)}01`, hasta: hoy };
}

/** Días entre dos fechas válidas, contando las dos (del 1 al 1 = 1 día). */
export function diasDelRango(desde, hasta) {
    return Math.round((Date.parse(`${hasta}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`)) / 86_400_000) + 1;
}

/**
 * Errores del rango, por campo: { desde?, hasta? }. Vacío si se puede pedir el resumen.
 * Un campo de fecha a medio escribir llega como "" desde <input type="date">.
 */
export function erroresRango(desde, hasta) {
    const errores = {};
    const formato = "Escribe una fecha real con formato AAAA-MM-DD (ej. 2026-12-01).";
    if (desde === "") errores.desde = "Elige la fecha «Desde».";
    else if (!esFechaValida(desde)) errores.desde = formato;
    if (hasta === "") errores.hasta = "Elige la fecha «Hasta».";
    else if (!esFechaValida(hasta)) errores.hasta = formato;
    if (errores.desde || errores.hasta) return errores;
    if (desde > hasta) return { hasta: `No puede ser anterior a «Desde» (${desde}).` };
    const dias = diasDelRango(desde, hasta);
    if (dias > MAX_DIAS_RANGO) return { hasta: `El rango admite máximo ${MAX_DIAS_RANGO} días (tiene ${dias}).` };
    return {};
}

/** "12 sesiones" / "1 sesión". */
export const textoSesiones = (total) => (total === 1 ? "1 sesión" : `${total} sesiones`);

/** Tiempo total del resumen, como el mockup P-11: "5 h 0 min", "47 min", "59 s". */
export function textoTiempoTotal(segundos) {
    if (segundos < 60) return `${segundos} s`;
    const horas = Math.floor(segundos / 3600);
    const minutos = Math.floor((segundos % 3600) / 60);
    return horas > 0 ? `${horas} h ${minutos} min` : `${minutos} min`;
}

/** Texto del botón principal: "Descargar 12 sesiones", o "Descargar" si no hay nada que bajar. */
export const textoDescargar = (total) => (total > 0 ? `Descargar ${textoSesiones(total)}` : "Descargar");

/**
 * El nombre del archivo que manda el servidor en Content-Disposition, con o sin comillas:
 * attachment; filename="tiempos-2026-12-01-a-2026-12-21.csv". Si no viene, uno de respaldo.
 */
export function nombreDelArchivo(cabecera, respaldo) {
    const encontrado = /filename="?([^";]+)"?/i.exec(cabecera ?? "");
    return encontrado ? encontrado[1] : respaldo;
}
