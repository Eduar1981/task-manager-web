// fechas.js — Fechas en hora de Colombia (UTC-5, sin horario de verano).
// El estándar pide ISO 8601 con zona horaria: "2026-12-09T20:45:00-05:00".

const DESFASE_COLOMBIA_MS = -5 * 60 * 60 * 1000;

/** Convierte un Date a "AAAA-MM-DDTHH:mm:ss-05:00". */
export function fechaHoraColombia(fecha) {
    const local = new Date(fecha.getTime() + DESFASE_COLOMBIA_MS);
    return local.toISOString().slice(0, 19) + "-05:00";
}

/** Fecha de hoy en Colombia como "AAAA-MM-DD". */
export function hoyColombia() {
    return fechaHoraColombia(new Date()).slice(0, 10);
}

/**
 * ¿El texto es una fecha real con formato AAAA-MM-DD?
 * "2026-02-30" tiene buen formato pero no existe: se rechaza.
 */
export function esFechaValida(texto) {
    if (typeof texto !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
    const fecha = new Date(`${texto}T00:00:00Z`);
    return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === texto;
}
