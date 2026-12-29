// tareas.controller.js — CONTROLADOR de tareas (etapa 4).
//
// Cada función hace tres cosas y nada más:
//   1. lee la petición (req.params, req.datosValidados),
//   2. le pide al modelo lo que necesita (con await),
//   3. responde con responderExito / responderError.
// No toca el arreglo de datos (eso es del modelo) ni valida formatos
// (eso ya lo hizo el middleware validar() antes de llegar aquí).
//
// Comparación con PHP: es el `TareaController` con métodos `index`, `show`,
// `store`, `update` y `destroy`. En Express 5, si una función `async` lanza
// un error, llega solo a manejarErrores (en PHP haría falta un try/catch).
//
// Etapa 7: el usuario sale de la sesión (req.usuario.id), que puso el middleware
// autenticar. Todas las consultas del modelo filtran por ese id (RN-01).

import * as Tarea from "../models/tarea.model.js";
import * as Sesion from "../models/sesion-pomodoro.model.js";
import { aRespuestaSesion } from "./pomodoros.controller.js";
import { responderExito, responderError } from "../helpers/respuestas.js";
import { fechaHoraColombia, hoyColombia } from "../helpers/fechas.js";
import { revisarRangoFechas } from "../validators/tarea.validator.js";
import { MAXIMO_TAREAS_DEMO } from "../config/demo.js";

const NO_ENCONTRADA = "No encontramos esa tarea.";

/** RN-05: vencida = pendiente y ya pasó la fecha fin estimada (en hora de Colombia). */
function estaVencida(tarea, hoy = hoyColombia()) {
    return !tarea.completada && tarea.fecha_fin_estimada !== null && tarea.fecha_fin_estimada < hoy;
}

/**
 * La "vista" de la API: decide qué campos ve el cliente y en qué formato.
 * Nunca se exponen el id interno, usuario_id ni estado.
 */
function aRespuesta(tarea) {
    return {
        id: tarea.uuid,
        titulo: tarea.titulo,
        descripcion: tarea.descripcion,
        prioridad: tarea.prioridad,
        fecha_inicio: tarea.fecha_inicio,
        fecha_fin_estimada: tarea.fecha_fin_estimada,
        completada: tarea.completada,
        completada_en: tarea.completada_en ? fechaHoraColombia(tarea.completada_en) : null,
        vencida: estaVencida(tarea),
        creado_en: fechaHoraColombia(tarea.creado_en),
        actualizado_en: tarea.actualizado_en ? fechaHoraColombia(tarea.actualizado_en) : null,
    };
}

// GET /api/v1/tareas?completada=&buscar=&orden=&dir=&pagina=&por_pagina= — Listar (RF-11, RF-12, RF-18, RF-19, RF-25, RF-26)
export async function listar(req, res) {
    const { completada, buscar, orden, dir, pagina, porPagina } = req.datosValidados;
    const { tareas, total } = await Tarea.listar(req.usuario.id, { completada, buscar, orden, dir, pagina, porPagina });

    return responderExito(res, {
        datos: tareas.map(aRespuesta),
        meta: { pagina, por_pagina: porPagina, total, total_paginas: Math.ceil(total / porPagina) },
    });
}

/** RN-11: si al completar o eliminar se terminó su pomodoro, la respuesta lo trae en meta. */
const metaPomodoro = (sesion) => (sesion ? { pomodoro_terminado: aRespuestaSesion(sesion) } : undefined);

// GET /api/v1/tareas/:uuid — Ver detalle (RF-13, RF-17)
// Iteración 11: con el tiempo invertido (solo sesiones terminadas). La lista no lo trae,
// para no sumar en cada fila.
export async function verDetalle(req, res) {
    const tarea = await Tarea.buscar(req.params.uuid, req.usuario.id);
    if (!tarea) return responderError(res, 404, NO_ENCONTRADA);
    const tiempo = await Sesion.tiempoInvertido(tarea.id, req.usuario.id);
    return responderExito(res, { datos: { ...aRespuesta(tarea), ...tiempo } });
}

// POST /api/v1/tareas — Crear (RF-10, RF-20 a RF-24)
export async function crear(req, res) {
    // Iteración 9: una demo tiene hasta 30 tareas, contando las eliminadas (siguen en la base hasta
    // la limpieza). Sin bloqueo, como el límite de 50 demos: dos peticiones a la vez pueden dejar 31.
    if (req.usuario.es_demo === 1 && (await Tarea.contarTodas(req.usuario.id)) >= MAXIMO_TAREAS_DEMO) {
        return responderError(res, 409, `La demo permite hasta ${MAXIMO_TAREAS_DEMO} tareas, contando las eliminadas.`);
    }
    // Solo campos validados: el cliente nunca envía id, usuario_id, estado ni completada.
    const tarea = await Tarea.crear(req.usuario.id, req.datosValidados);
    return responderExito(res, { status: 201, mensaje: "Tarea creada.", datos: aRespuesta(tarea) });
}

// PATCH /api/v1/tareas/:uuid — Editar, completar o reabrir (RF-14, RF-15, RF-17)
export async function editar(req, res) {
    const { uuid } = req.params;
    const cambios = req.datosValidados;

    const actual = await Tarea.buscar(uuid, req.usuario.id);
    if (!actual) return responderError(res, 404, NO_ENCONTRADA);

    // El rango se revisa con los valores que quedarían después del cambio:
    // por eso va aquí y no en el validador, que no conoce la tarea guardada.
    const inicio = cambios.fecha_inicio ?? actual.fecha_inicio;
    const fin = "fecha_fin_estimada" in cambios ? cambios.fecha_fin_estimada : actual.fecha_fin_estimada;
    const errorRango = revisarRangoFechas(inicio, fin);
    if (errorRango) {
        const campo = "fecha_fin_estimada" in cambios ? "fecha_fin_estimada" : "fecha_inicio";
        const texto = campo === "fecha_inicio"
            ? `No puede ser posterior a la fecha fin estimada (${fin}).`
            : errorRango;
        return responderError(res, 400, "Revisa los datos marcados.", { [campo]: texto });
    }

    const actualizada = await Tarea.actualizar(uuid, req.usuario.id, cambios);
    if (!actualizada) return responderError(res, 404, NO_ENCONTRADA);
    const { tarea, pomodoroTerminado } = actualizada;

    const campos = Object.keys(cambios);
    let mensaje = "Tarea actualizada.";
    if (campos.length === 1 && campos[0] === "completada") {
        mensaje = tarea.completada ? "Tarea completada." : "Tarea marcada como pendiente.";
    }
    return responderExito(res, { mensaje, datos: aRespuesta(tarea), meta: metaPomodoro(pomodoroTerminado) });
}

// DELETE /api/v1/tareas/:uuid — Eliminar (RF-16): eliminación LÓGICA (ADR-010).
export async function eliminar(req, res) {
    const eliminada = await Tarea.inactivar(req.params.uuid, req.usuario.id);
    if (!eliminada) return responderError(res, 404, NO_ENCONTRADA);
    return responderExito(res, { mensaje: "Tarea eliminada.", meta: metaPomodoro(eliminada.pomodoroTerminado) });
}
