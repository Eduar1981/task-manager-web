// tiempos.js — Una sesión de pomodoro como fila de la hoja de tiempos (iteración 11, RF-46,
// ADR-020 con las columnas aprobadas por Eduar el 2026-12-26).
//
// Funciones puras, sin base de datos ni HTTP: así se prueban con números (la suma de
// Minutos y Horas frente a los segundos exactos) y el CSV y el JSON salen del MISMO dato.
//
// Redondeo (aprobado por Eduar): Minutos con 2 decimales y Horas con 4. Con 2 decimales en
// las horas, 25 min darían 0,42 h y 12 pomodoros sumarían 5,04 h en vez de 5,00; con 4 dan
// 0,4167 y suman 5,0004. Se redondea con ENTEROS: centésimas de minuto = segundos × 5 / 3 y
// diezmilésimas de hora = segundos × 25 / 9. Ninguna de las dos divisiones puede caer justo
// en ,5 con segundos enteros (haría falta un número par igual a uno impar), así que el
// redondeo nunca depende de cómo se desempata.

import { fechaHoraColombia } from "./fechas.js";
import { armarCsv, campoTexto, decimalConComa } from "./csv.js";

/** El orden aprobado por Eduar (2026-12-26). */
export const ENCABEZADO_CSV = ["Fecha", "Hora de inicio", "Hora de fin", "Minutos", "Horas", "Tarea", "Estado de la tarea", "Resultado"];

const TEXTO_RESULTADO = { completado: "Completado", interrumpido: "Interrumpido" };
const TEXTO_ESTADO_TAREA = { pendiente: "Pendiente", completada: "Completada", eliminada: "Eliminada" };

/** Centésimas de minuto (entero): 378 s → 630, es decir 6,30 min. */
export const centesimasDeMinuto = (segundos) => Math.round((segundos * 5) / 3);
/** Diezmilésimas de hora (entero): 1500 s → 4167, es decir 0,4167 h. */
export const diezmilesimasDeHora = (segundos) => Math.round((segundos * 25) / 9);

/** RN-11: una tarea eliminada conserva sus tiempos y sale como «Eliminada». */
export function estadoTarea(sesion) {
    if (sesion.tarea_estado === "inactivo") return "eliminada";
    return sesion.tarea_completada ? "completada" : "pendiente";
}

/**
 * Los datos de una sesión TERMINADA, en hora de Colombia. «fecha» es el día en que EMPEZÓ,
 * igual que el rango y el ciclo del día: una sesión de 23:50 a 00:15 sale con la fecha del
 * día en que empezó y la hora de fin 00:15:00.
 */
export function aRegistroDeTiempo(sesion) {
    const inicio = fechaHoraColombia(sesion.inicio);
    const fin = fechaHoraColombia(sesion.fin);
    return {
        fecha: inicio.slice(0, 10),
        hora_inicio: inicio.slice(11, 19),
        hora_fin: fin.slice(11, 19),
        inicio,
        fin,
        duracion_segundos: sesion.duracion_segundos,
        centesimas_minuto: centesimasDeMinuto(sesion.duracion_segundos),
        diezmilesimas_hora: diezmilesimasDeHora(sesion.duracion_segundos),
        tarea: sesion.tarea_titulo,
        tarea_id: sesion.tarea_uuid,
        estado_tarea: estadoTarea(sesion),
        resultado: sesion.resultado,
    };
}

/** Una línea del CSV, con las columnas de ENCABEZADO_CSV. */
function filaCsv(r) {
    return [
        r.fecha, // sin comillas: Excel la reconoce como fecha
        r.hora_inicio,
        r.hora_fin,
        decimalConComa(r.centesimas_minuto, 2), // números sin comillas y con coma decimal
        decimalConComa(r.diezmilesimas_hora, 4),
        campoTexto(r.tarea), // el único texto que escribió el usuario: protegido contra fórmulas
        campoTexto(TEXTO_ESTADO_TAREA[r.estado_tarea]),
        campoTexto(TEXTO_RESULTADO[r.resultado]),
    ];
}

/** El CSV completo de las sesiones (sin fila de totales, para importarlo tal cual). */
export function csvDeTiempos(sesiones) {
    return armarCsv(ENCABEZADO_CSV, sesiones.map((s) => filaCsv(aRegistroDeTiempo(s))));
}

/**
 * El JSON (ADR-020 §3): los mismos datos, para otro programa. Las horas van completas en
 * ISO 8601 con −05:00; los valores son los códigos de la API (completado, eliminada…);
 * duracion_segundos es el dato exacto y minutos y horas llevan el mismo redondeo del CSV.
 */
export function jsonDeTiempos(sesiones, { desde, hasta, exportadoEn }) {
    const registros = sesiones.map(aRegistroDeTiempo);
    return {
        exportado_en: fechaHoraColombia(exportadoEn),
        desde,
        hasta,
        total_sesiones: registros.length,
        total_segundos: registros.reduce((suma, r) => suma + r.duracion_segundos, 0),
        sesiones: registros.map((r) => ({
            fecha: r.fecha,
            inicio: r.inicio,
            fin: r.fin,
            duracion_segundos: r.duracion_segundos,
            duracion_minutos: r.centesimas_minuto / 100,
            duracion_horas: r.diezmilesimas_hora / 10000,
            tarea: r.tarea,
            tarea_id: r.tarea_id,
            estado_tarea: r.estado_tarea,
            resultado: r.resultado,
        })),
    };
}

/** tiempos-2026-12-01-a-2026-12-21.csv */
export const nombreArchivo = ({ desde, hasta }, extension) => `tiempos-${desde}-a-${hasta}.${extension}`;
