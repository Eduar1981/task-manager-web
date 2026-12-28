// pomodoro.validator.js — Entrada de POST /tareas/{uuid}/pomodoros (iteración 11, SDD 1.20 §5, ADR-021).
//
// El cuerpo es OPCIONAL y tiene tres formas:
//   1. vacío (o sin ninguno de los campos de abajo) → se usa la configuración guardada;
//   2. { configuracion: { trabajo_minutos, descanso_minutos, descanso_largo_minutos, pomodoros_por_ciclo },
//        guardar_en: "tarea" | "todas" } → se guarda y se inicia con esos valores;
//   3. { restablecer: true } → la tarea deja sus valores propios y sigue los generales (o los de fábrica).
//
// RN-07: el cliente NUNCA manda horas ni segundos. Solo minutos y el ciclo, y el servidor los
// convierte. Cualquier otro campo (inicio, fin, duracion_planeada_segundos, resultado, o uno de
// más dentro de configuracion) se IGNORA: no llega al modelo porque `datos` se arma solo con
// los campos permitidos (lista blanca), igual que en las tareas.
//
// Validar y rechazar, no limpiar a escondidas: "25" (texto), 2.5 o 0 no se convierten; dan 400
// con el campo exacto, por ejemplo errores["configuracion.trabajo_minutos"].

import { CAMPOS, LIMITES, GUARDAR_EN } from "../config/pomodoro.js";
import { esObjeto, hayErrores } from "./comunes.js";
import { esFechaValida, hoyColombia } from "../helpers/fechas.js";

/** Lo que el modelo recibe cuando no hay cambios de configuración. */
export const SIN_CAMBIOS = Object.freeze({ tipo: "ninguno" });

const rango = (campo) => `Escribe un número entero de ${LIMITES[campo].min} a ${LIMITES[campo].max}.`;

function revisarValor(campo, valor) {
    if (valor === undefined) return `Falta este valor. ${rango(campo)}`;
    // Number.isInteger es falso para "25", 2.5, NaN, true y null: solo pasan enteros de JSON.
    if (!Number.isInteger(valor) || valor < LIMITES[campo].min || valor > LIMITES[campo].max) return rango(campo);
}

/**
 * @returns {{ datos: { cambio: {tipo:"ninguno"} | {tipo:"restablecer"}
 *   | {tipo:"guardar", guardarEn:"tarea"|"todas", valores:Record<string, number>} }, errores: null }
 *   | { mensaje: string, errores: Record<string, string> }}
 */
export function validarIniciar(cuerpo) {
    if (!esObjeto(cuerpo)) {
        return { mensaje: "Revisa la configuración del pomodoro.", errores: { cuerpo: "Envía los datos como un objeto JSON." } };
    }

    const tieneConfiguracion = cuerpo.configuracion !== undefined;
    const tieneGuardarEn = cuerpo.guardar_en !== undefined;
    const tieneRestablecer = cuerpo.restablecer !== undefined;

    if (!tieneConfiguracion && !tieneGuardarEn && !tieneRestablecer) return { datos: { cambio: SIN_CAMBIOS }, errores: null };

    const errores = {};
    const mensaje = "Revisa la configuración del pomodoro.";

    if (tieneRestablecer) {
        if (tieneConfiguracion || tieneGuardarEn) {
            errores.restablecer = "Envía restablecer o configuracion con guardar_en, no los dos.";
        } else if (cuerpo.restablecer !== true) {
            errores.restablecer = "Usa true para volver a los valores generales.";
        }
        return hayErrores(errores) ? { mensaje, errores } : { datos: { cambio: { tipo: "restablecer" } }, errores: null };
    }

    // configuracion y guardar_en van juntos o ninguno.
    if (!tieneConfiguracion) {
        errores.configuracion = "Envía configuracion junto con guardar_en.";
    } else if (!esObjeto(cuerpo.configuracion)) {
        errores.configuracion = `Envía un objeto con ${CAMPOS.join(", ")}.`;
    } else {
        for (const campo of CAMPOS) {
            const texto = revisarValor(campo, cuerpo.configuracion[campo]);
            if (texto) errores[`configuracion.${campo}`] = texto;
        }
    }
    if (!tieneGuardarEn) {
        errores.guardar_en = "Elige dónde guardar los cambios: tarea (solo esta tarea) o todas (todas mis tareas).";
    } else if (!GUARDAR_EN.includes(cuerpo.guardar_en)) {
        errores.guardar_en = "Usa tarea (solo esta tarea) o todas (todas mis tareas).";
    }
    if (hayErrores(errores)) return { mensaje, errores };

    // Lista blanca: solo los cuatro valores. Lo demás que venga en configuracion se descarta.
    const valores = Object.fromEntries(CAMPOS.map((campo) => [campo, cuerpo.configuracion[campo]]));
    return { datos: { cambio: { tipo: "guardar", guardarEn: cuerpo.guardar_en, valores } }, errores: null };
}

// ---------- Rango de fechas: GET /pomodoros (RF-47) y /pomodoros/exportar (RF-46) ----------
//
// `desde` y `hasta` son días de Colombia "AAAA-MM-DD", ambos incluidos. Sin ninguno de los
// dos: del 1 del mes actual a hoy. Uno solo, una fecha inválida, desde posterior a hasta o
// más de 366 días: 400 con el campo exacto. Un parámetro desconocido también es un error,
// igual que en la lista de tareas.

export const MAX_DIAS_RANGO = 366;
export const FORMATOS_EXPORTAR = ["csv", "json"];
const PARAMETROS_RANGO = ["desde", "hasta", "pagina", "por_pagina"];
const PARAMETROS_EXPORTAR = ["formato", "desde", "hasta"];
const POR_PAGINA = { defecto: 20, maximo: 100 };
const MENSAJE_RANGO = "Revisa las fechas.";

/** Días entre dos fechas válidas "AAAA-MM-DD", contando las dos (del 1 al 1 = 1 día). */
export function diasDelRango(desde, hasta) {
    return Math.round((Date.parse(`${hasta}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`)) / 86_400_000) + 1;
}

function revisarRango(query, errores) {
    const tieneDesde = query.desde !== undefined;
    const tieneHasta = query.hasta !== undefined;
    if (!tieneDesde && !tieneHasta) {
        const hoy = hoyColombia();
        return { desde: `${hoy.slice(0, 8)}01`, hasta: hoy }; // el mes actual, hasta hoy
    }
    const formato = "Escribe una fecha real con formato AAAA-MM-DD (ej. 2026-12-01).";
    if (!tieneDesde) errores.desde = "Falta la fecha «Desde». Envía desde y hasta juntos, o ninguno.";
    else if (!esFechaValida(query.desde)) errores.desde = formato;
    if (!tieneHasta) errores.hasta = "Falta la fecha «Hasta». Envía desde y hasta juntos, o ninguno.";
    else if (!esFechaValida(query.hasta)) errores.hasta = formato;
    if (errores.desde || errores.hasta) return null;

    const { desde, hasta } = query;
    if (desde > hasta) {
        errores.hasta = `No puede ser anterior a «Desde» (${desde}).`;
        return null;
    }
    const dias = diasDelRango(desde, hasta);
    if (dias > MAX_DIAS_RANGO) {
        errores.hasta = `El rango admite máximo ${MAX_DIAS_RANGO} días (tiene ${dias}).`;
        return null;
    }
    return { desde, hasta };
}

function revisarDesconocidos(query, permitidos, errores) {
    for (const nombre of Object.keys(query)) {
        if (!permitidos.includes(nombre)) errores[nombre] = "Este parámetro no existe.";
    }
}

const enteroPositivo = (valor) => (typeof valor === "string" && /^\d+$/.test(valor) && Number(valor) >= 1 ? Number(valor) : null);

/** GET /pomodoros?desde=&hasta=&pagina=&por_pagina= (RF-47). */
export function validarRangoSesiones(query) {
    const errores = {};
    revisarDesconocidos(query, PARAMETROS_RANGO, errores);
    const rangoValido = revisarRango(query, errores);
    const datos = { ...rangoValido, pagina: 1, porPagina: POR_PAGINA.defecto };
    if (query.pagina !== undefined) {
        datos.pagina = enteroPositivo(query.pagina);
        if (datos.pagina === null) errores.pagina = "Debe ser un número entero mayor o igual a 1.";
    }
    if (query.por_pagina !== undefined) {
        const valor = enteroPositivo(query.por_pagina);
        if (valor === null) errores.por_pagina = "Debe ser un número entero mayor o igual a 1.";
        else datos.porPagina = Math.min(valor, POR_PAGINA.maximo);
    }
    if (hayErrores(errores)) return { mensaje: MENSAJE_RANGO, errores };
    return { datos, errores: null };
}

/** GET /pomodoros/exportar?formato=csv|json&desde=&hasta= (RF-46). Sin formato: csv. */
export function validarExportar(query) {
    const errores = {};
    revisarDesconocidos(query, PARAMETROS_EXPORTAR, errores);
    const rangoValido = revisarRango(query, errores);
    const formato = query.formato ?? "csv";
    if (!FORMATOS_EXPORTAR.includes(formato)) errores.formato = "Elige el formato: csv (para Excel) o json.";
    if (hayErrores(errores)) {
        return { mensaje: errores.desde || errores.hasta ? MENSAJE_RANGO : "Revisa los datos de la exportación.", errores };
    }
    return { datos: { ...rangoValido, formato }, errores: null };
}
