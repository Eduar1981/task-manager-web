// pomodoros.controller.js — CONTROLADOR del pomodoro (iteración 11, SDD §5, ADR-019).
//
// Igual que el de tareas: lee la petición, le pide al modelo y responde. Aquí, además,
// TRADUCE los errores del modelo ({ error: "tarea_completada" }) a HTTP. El modelo no sabe
// de códigos HTTP y el controlador no sabe de SQL.
//   PHP:  return match ($r['error']) { 'tarea_completada' => response(409, '…'), … };
//   Node: const [status, mensaje] = ERRORES_HTTP[r.error];
//
// Ningún endpoint lee req.body: inicio, fin y duración salen del reloj de la base (RN-07).
// Si el cliente manda {"inicio": "..."}, se ignora.

import * as Sesion from "../models/sesion-pomodoro.model.js";
import { responderExito, responderError } from "../helpers/respuestas.js";
import { fechaHoraColombia } from "../helpers/fechas.js";

const { ERROR } = Sesion;

const ERRORES_HTTP = {
    [ERROR.TAREA_NO_EXISTE]: [404, "No encontramos esa tarea."],
    [ERROR.TAREA_COMPLETADA]: [409, "Esta tarea ya está completada. Reábrela para trabajar en ella."],
    [ERROR.NO_EXISTE]: [404, "No encontramos ese pomodoro."],
    [ERROR.YA_TERMINADA]: [409, "Este pomodoro ya terminó."],
};

/**
 * La "vista" de una sesión en la API (SDD §5). Nunca salen los ids internos.
 * En curso: con segundos_restantes y ahora (para que el navegador corrija su reloj, RNF-22).
 * Terminada: con fin y duracion_segundos; si quedó completada, también el descanso (RN-12).
 * La usa también el controlador de tareas para meta.pomodoro_terminado (RN-11).
 */
export function aRespuestaSesion(sesion) {
    const respuesta = {
        id: sesion.uuid,
        tarea: { id: sesion.tarea_uuid, titulo: sesion.tarea_titulo },
        inicio: fechaHoraColombia(sesion.inicio),
        fin_planeado: fechaHoraColombia(sesion.fin_planeado),
        duracion_planeada_segundos: sesion.duracion_planeada_segundos,
        resultado: sesion.resultado,
        numero_en_ciclo: sesion.numero_en_ciclo,
    };
    if (sesion.resultado === "en_curso") {
        respuesta.segundos_restantes = sesion.segundos_restantes;
        respuesta.ahora = fechaHoraColombia(sesion.ahora);
        return respuesta;
    }
    respuesta.fin = fechaHoraColombia(sesion.fin);
    respuesta.duracion_segundos = sesion.duracion_segundos;
    if (sesion.resultado === "completado") {
        respuesta.completados_en_ciclo = sesion.completados_en_ciclo;
        respuesta.descanso_minutos = sesion.descanso_minutos;
    }
    return respuesta;
}

function responderErrorDelModelo(res, error) {
    const [status, mensaje] = ERRORES_HTTP[error];
    return responderError(res, status, mensaje);
}

// POST /api/v1/tareas/:uuid/pomodoros — Iniciar (RF-40, RF-41)
export async function iniciar(req, res) {
    const r = await Sesion.iniciar(req.usuario.id, req.params.uuid);
    if (r.error === ERROR.YA_HAY_UNO_EN_CURSO) {
        // enCurso puede ser null si justo terminó entre el choque y la consulta.
        const mensaje = r.enCurso
            ? `Ya tienes un pomodoro en curso en «${r.enCurso.tarea_titulo}».`
            : "Ya tienes un pomodoro en curso.";
        return responderError(res, 409, mensaje);
    }
    if (r.error) return responderErrorDelModelo(res, r.error);
    return responderExito(res, { status: 201, mensaje: "Pomodoro iniciado.", datos: aRespuestaSesion(r.sesion) });
}

// GET /api/v1/pomodoros/activo — El pomodoro en curso, o null (RF-42, RF-43, RF-45)
export async function activo(req, res) {
    const { activo: enCurso, cerrado } = await Sesion.activo(req.usuario.id);
    return responderExito(res, {
        datos: enCurso ? aRespuestaSesion(enCurso) : null,
        // Solo si EN ESTA consulta se cerró uno vencido: la interfaz avisa
        // «terminó mientras no estabas» una sola vez (RF-43).
        meta: cerrado ? { cerrado: aRespuestaSesion(cerrado) } : undefined,
    });
}

// POST /api/v1/pomodoros/:uuid/terminar — Terminar (RF-44)
export async function terminar(req, res) {
    const r = await Sesion.terminar(req.usuario.id, req.params.uuid);
    if (r.error) return responderErrorDelModelo(res, r.error);
    const mensaje = r.sesion.resultado === "completado" ? "Pomodoro completado." : "Pomodoro terminado.";
    return responderExito(res, { mensaje, datos: aRespuestaSesion(r.sesion) });
}
