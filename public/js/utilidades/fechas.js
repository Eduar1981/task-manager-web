// fechas.js — Formato de fechas para mostrar (es-CO, zona de Colombia).
// No se usa new Date("2026-12-09") para mostrar fechas solas: JavaScript la
// tomaría como medianoche UTC, que en Colombia es el día ANTERIOR a las 7 p. m.

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sept", "oct", "nov", "dic"];

function partes(texto) {
    const [anio, mes, dia] = texto.slice(0, 10).split("-").map(Number);
    return { anio, mes, dia };
}

/** Hoy en Colombia como "AAAA-MM-DD" (en-CA da ese formato). Igual que hoyColombia() del servidor. */
export function hoyColombia() {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(new Date());
}

/** "2026-12-09" → "9 dic" (con el año solo si no es el actual). */
export function fechaCorta(texto) {
    const { anio, mes, dia } = partes(texto);
    const corta = `${dia} ${MESES[mes - 1]}`;
    return anio === Number(hoyColombia().slice(0, 4)) ? corta : `${corta} ${anio}`;
}

/** "2026-12-09" → "9 dic 2026" (siempre con el año, para "Más detalles"). */
export function fechaLarga(texto) {
    const { anio, mes, dia } = partes(texto);
    return `${dia} ${MESES[mes - 1]} ${anio}`;
}

/** "AAAA-MM-DD" con fecha real (2026-02-30 no existe). Igual que esFechaValida() del servidor. */
export function esFechaValida(texto) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
    const { anio, mes, dia } = partes(texto);
    const fecha = new Date(Date.UTC(anio, mes - 1, dia));
    return fecha.getUTCFullYear() === anio && fecha.getUTCMonth() === mes - 1 && fecha.getUTCDate() === dia;
}
