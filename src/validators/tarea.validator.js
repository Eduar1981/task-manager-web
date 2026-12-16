// tarea.validator.js — Reglas de entrada de las tareas (RF-20 a RF-24, ADR-013).
// Principio del estándar de backend §1: validar y RECHAZAR, no "limpiar" a escondidas.
// Solo se normaliza lo inocuo (quitar espacios de los extremos).
// Los límites coinciden con la base de datos (03-sdd.md §4.2) y serán los del frontend.
//
// Cada función devuelve { datos, errores }:
//   datos   → solo los campos permitidos, ya normalizados
//   errores → { campo: "mensaje que explica cómo corregir" } o null si todo está bien

import { esFechaValida, hoyColombia } from "../helpers/fechas.js";

export const LIMITES = {
    titulo: { min: 1, max: 150 },
    descripcion: { max: 1000 },
    prioridades: ["baja", "media", "alta"],
    porPaginaDefecto: 20,
    porPaginaMaximo: 100,
    buscar: { max: 100 },
    // Lista blanca de columnas para ordenar (RF-26). En SQL no se puede usar `?`
    // en ORDER BY, así que SOLO estos valores pueden llegar al modelo.
    ordenes: ["titulo", "prioridad", "fecha_fin_estimada"],
    direcciones: ["asc", "desc"],
};

const esObjeto = (valor) => valor !== null && typeof valor === "object" && !Array.isArray(valor);
const hayErrores = (errores) => (Object.keys(errores).length > 0 ? errores : null);

// ---------- Reglas por campo (devuelven el mensaje de error o undefined) ----------

// Cuando llegan bytes que no son UTF-8 válido (ej. una "ó" enviada en Windows-1252),
// express.json los cambia en silencio por "�" (U+FFFD). Se rechaza en vez de guardar
// un texto dañado: validar y rechazar, no limpiar a escondidas.
const TEXTO_DANADO = "El texto tiene caracteres que no se pudieron leer. Envíalo con codificación UTF-8.";
const estaDanado = (texto) => texto.includes("�");

function revisarTitulo(valor) {
    if (typeof valor !== "string" || valor.trim() === "") return "El título es obligatorio.";
    if (estaDanado(valor)) return TEXTO_DANADO;
    if (valor.trim().length > LIMITES.titulo.max) {
        return `El título admite máximo ${LIMITES.titulo.max} caracteres (tiene ${valor.trim().length}).`;
    }
}

function revisarDescripcion(valor) {
    if (valor === null) return;
    if (typeof valor !== "string") return "La descripción debe ser texto.";
    if (estaDanado(valor)) return TEXTO_DANADO;
    if (valor.trim().length > LIMITES.descripcion.max) {
        return `La descripción admite máximo ${LIMITES.descripcion.max} caracteres (tiene ${valor.trim().length}).`;
    }
}

function revisarPrioridad(valor) {
    if (!LIMITES.prioridades.includes(valor)) return "Elige una prioridad: baja, media o alta.";
}

function revisarFecha(valor, nombre, { obligatoria }) {
    if (valor === null) return obligatoria ? `La ${nombre} es obligatoria.` : undefined;
    if (!esFechaValida(valor)) return `La ${nombre} debe ser una fecha real con formato AAAA-MM-DD (ej. 2026-12-31).`;
}

/** La fecha fin estimada no puede ser anterior a la de inicio (ADR-013). */
export function revisarRangoFechas(fechaInicio, fechaFinEstimada) {
    if (fechaFinEstimada && fechaInicio && fechaFinEstimada < fechaInicio) {
        return `No puede ser anterior a la fecha de inicio (${fechaInicio}).`;
    }
}

const normalizarDescripcion = (valor) => {
    if (valor === null) return null;
    const limpio = valor.trim();
    return limpio === "" ? null : limpio;
};

// ---------- Validadores por acción ----------

/** POST /tareas — crea con los campos permitidos y sus valores por defecto. */
export function validarCrear(cuerpo) {
    if (!esObjeto(cuerpo)) return { errores: { cuerpo: "Envía los datos de la tarea como un objeto JSON." } };

    const errores = {};
    const mensaje = (campo, texto) => { if (texto) errores[campo] = texto; };

    mensaje("titulo", revisarTitulo(cuerpo.titulo));
    if (cuerpo.descripcion !== undefined) mensaje("descripcion", revisarDescripcion(cuerpo.descripcion));
    if (cuerpo.prioridad !== undefined) mensaje("prioridad", revisarPrioridad(cuerpo.prioridad));
    if (cuerpo.fecha_inicio !== undefined) {
        mensaje("fecha_inicio", revisarFecha(cuerpo.fecha_inicio, "fecha de inicio", { obligatoria: true }));
    }
    if (cuerpo.fecha_fin_estimada !== undefined) {
        mensaje("fecha_fin_estimada", revisarFecha(cuerpo.fecha_fin_estimada, "fecha fin estimada", { obligatoria: false }));
    }

    const fechaInicio = cuerpo.fecha_inicio ?? hoyColombia(); // ADR-013: si no se envía, hoy
    const fechaFin = cuerpo.fecha_fin_estimada ?? null;
    if (!errores.fecha_inicio && !errores.fecha_fin_estimada) {
        mensaje("fecha_fin_estimada", revisarRangoFechas(fechaInicio, fechaFin));
    }

    if (hayErrores(errores)) return { errores };

    return {
        datos: {
            titulo: cuerpo.titulo.trim(),
            descripcion: normalizarDescripcion(cuerpo.descripcion ?? null),
            prioridad: cuerpo.prioridad ?? "media",
            fecha_inicio: fechaInicio,
            fecha_fin_estimada: fechaFin,
        },
        errores: null,
    };
}

const CAMPOS_EDITABLES = ["titulo", "descripcion", "prioridad", "fecha_inicio", "fecha_fin_estimada", "completada"];

/**
 * PATCH /tareas/{uuid} — solo los campos enviados.
 * El rango de fechas se revisa en la ruta, porque necesita los valores actuales de la tarea.
 */
export function validarEditar(cuerpo) {
    if (!esObjeto(cuerpo)) return { errores: { cuerpo: "Envía los cambios como un objeto JSON." } };

    const enviados = CAMPOS_EDITABLES.filter((campo) => cuerpo[campo] !== undefined);
    if (enviados.length === 0) {
        return {
            mensaje: "No enviaste ningún dato para cambiar.",
            errores: { cuerpo: `Envía al menos uno de estos campos: ${CAMPOS_EDITABLES.join(", ")}.` },
        };
    }

    const errores = {};
    const reglas = {
        titulo: () => revisarTitulo(cuerpo.titulo),
        descripcion: () => revisarDescripcion(cuerpo.descripcion),
        prioridad: () => revisarPrioridad(cuerpo.prioridad),
        fecha_inicio: () => revisarFecha(cuerpo.fecha_inicio, "fecha de inicio", { obligatoria: true }),
        fecha_fin_estimada: () => revisarFecha(cuerpo.fecha_fin_estimada, "fecha fin estimada", { obligatoria: false }),
        completada: () => (typeof cuerpo.completada === "boolean" ? undefined : "Usa true (completada) o false (pendiente)."),
    };
    for (const campo of enviados) {
        const texto = reglas[campo]();
        if (texto) errores[campo] = texto;
    }
    if (hayErrores(errores)) return { errores };

    const datos = {};
    for (const campo of enviados) {
        if (campo === "titulo") datos.titulo = cuerpo.titulo.trim();
        else if (campo === "descripcion") datos.descripcion = normalizarDescripcion(cuerpo.descripcion);
        else datos[campo] = cuerpo[campo];
    }
    return { datos, errores: null };
}

const PARAMETROS_LISTA = ["completada", "buscar", "orden", "dir", "pagina", "por_pagina"];

function enteroPositivo(valor) {
    if (typeof valor !== "string" || !/^\d+$/.test(valor)) return null;
    const numero = Number(valor);
    return numero >= 1 ? numero : null;
}

/**
 * GET /tareas — filtros, búsqueda, orden y paginación (RF-12, RF-19, RF-25, RF-26).
 * Un parámetro desconocido es un error.
 */
export function validarFiltrosLista(query) {
    const errores = {};
    for (const nombre of Object.keys(query)) {
        if (!PARAMETROS_LISTA.includes(nombre)) errores[nombre] = "Este filtro no existe.";
    }

    const datos = {
        completada: undefined,
        buscar: undefined, // sin búsqueda
        orden: undefined, // sin orden elegido = orden por defecto (RF-18)
        dir: "asc",
        pagina: 1,
        porPagina: LIMITES.porPaginaDefecto,
    };

    // RF-25. `?buscar=a&buscar=b` llega como arreglo: se rechaza, solo se acepta un texto.
    if (query.buscar !== undefined) {
        if (typeof query.buscar !== "string") errores.buscar = "Envía un solo texto de búsqueda.";
        else if (estaDanado(query.buscar)) errores.buscar = TEXTO_DANADO;
        else if (query.buscar.trim().length > LIMITES.buscar.max) {
            errores.buscar = `La búsqueda admite máximo ${LIMITES.buscar.max} caracteres.`;
        } else if (query.buscar.trim() !== "") datos.buscar = query.buscar.trim(); // vacío = sin búsqueda
    }
    // RF-26: solo valores de la lista blanca.
    if (query.orden !== undefined) {
        if (LIMITES.ordenes.includes(query.orden)) datos.orden = query.orden;
        else errores.orden = `Ordena por una de estas columnas: ${LIMITES.ordenes.join(", ")}.`;
    }
    if (query.dir !== undefined) {
        if (query.orden === undefined) errores.dir = "Usa dir junto con orden (ej. ?orden=prioridad&dir=desc).";
        else if (LIMITES.direcciones.includes(query.dir)) datos.dir = query.dir;
        else errores.dir = "Usa asc (ascendente) o desc (descendente).";
    }

    if (query.completada !== undefined) {
        if (query.completada === "true") datos.completada = true;
        else if (query.completada === "false") datos.completada = false;
        else errores.completada = "Usa true (completadas) o false (pendientes).";
    }
    if (query.pagina !== undefined) {
        datos.pagina = enteroPositivo(query.pagina);
        if (datos.pagina === null) errores.pagina = "Debe ser un número entero mayor o igual a 1.";
    }
    if (query.por_pagina !== undefined) {
        const valor = enteroPositivo(query.por_pagina);
        if (valor === null) errores.por_pagina = "Debe ser un número entero mayor o igual a 1.";
        else datos.porPagina = Math.min(valor, LIMITES.porPaginaMaximo);
    }

    if (hayErrores(errores)) return { mensaje: "Revisa los filtros de la lista.", errores };
    return { datos, errores: null };
}
