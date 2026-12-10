// fechas.js — Fechas en hora de Colombia (UTC-5, sin horario de verano).
// El estándar pide ISO 8601 con zona horaria: "2026-12-09T20:45:00-05:00".

const DESFASE_COLOMBIA_MS = -5 * 60 * 60 * 1000;

/** Convierte un Date a "AAAA-MM-DDTHH:mm:ss-05:00". */
export function fechaHoraColombia(fecha) {
    const local = new Date(fecha.getTime() + DESFASE_COLOMBIA_MS);
    return local.toISOString().slice(0, 19) + "-05:00";
}
