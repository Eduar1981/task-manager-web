// pomodoros.controller.js — CONTROLADOR del pomodoro (iteración 11, SDD §5, ADR-019).
//
// Igual que el de tareas: lee la petición, le pide al modelo y responde. Aquí, además,
// TRADUCE los errores del modelo ({ error: "tarea_completada" }) a HTTP. El modelo no sabe
// de códigos HTTP y el controlador no sabe de SQL.
//   PHP:  return match ($r['error']) { 'tarea_completada' => response(409, '…'), … };
//   Node: const [status, mensaje] = ERRORES_HTTP[r.error];
//
// RN-07: inicio, fin y duración salen del reloj de la base. Desde 1.20, iniciar recibe un
// cuerpo OPCIONAL con la configuración en minutos (ya validado en req.datosValidados por
// pomodoro.validator.js); horas y segundos que mande el cliente nunca llegan aquí.

import * as Sesion from "../models/sesion-pomodoro.model.js";
import { responderExito, responderError } from "../helpers/respuestas.js";
import { fechaHoraColombia } from "../helpers/fechas.js";
import { FABRICA, LIMITES } from "../config/pomodoro.js";
import { SIN_CAMBIOS } from "../validators/pomodoro.validator.js";
import { aRegistroDeTiempo, csvDeTiempos, jsonDeTiempos, nombreArchivo } from "../helpers/tiempos.js";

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
 * pomodoros_por_ciclo y el descanso salen de la COPIA de la sesión, no de la configuración actual.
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
        pomodoros_por_ciclo: sesion.pomodoros_por_ciclo,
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
        respuesta.descanso_largo = sesion.descanso_largo;
        respuesta.descanso_minutos = sesion.descanso_minutos;
    }
    return respuesta;
}

function responderErrorDelModelo(res, error) {
    const [status, mensaje] = ERRORES_HTTP[error];
    return responderError(res, status, mensaje);
}

// GET /api/v1/tareas/:uuid/configuracion-pomodoro — Lo que aplica a la tarea (RF-50, RN-13)
// valores = propios de la tarea > generales del usuario > fábrica, con su origen. También
// van los generales (para el texto de «Restablecer valores», ADR-021 §7), los de fábrica y
// los límites, para que el modal valide con las mismas cifras que el servidor.
export async function configuracion(req, res) {
    const c = await Sesion.configuracion(req.usuario.id, req.params.uuid);
    if (!c) return responderError(res, 404, ERRORES_HTTP[ERROR.TAREA_NO_EXISTE][1]);
    const origen = c.propios ? "tarea" : c.generales ? "usuario" : "fabrica";
    return responderExito(res, {
        datos: {
            valores: c.propios ?? c.generales ?? { ...FABRICA },
            origen,
            generales: c.generales,
            fabrica: { ...FABRICA },
            limites: LIMITES,
        },
    });
}

// POST /api/v1/tareas/:uuid/pomodoros — Iniciar (RF-40, RF-41) y guardar la configuración (RF-51)
export async function iniciar(req, res) {
    const { cambio } = req.datosValidados ?? { cambio: SIN_CAMBIOS };
    const r = await Sesion.iniciar(req.usuario.id, req.params.uuid, cambio);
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

// ---------- Resumen y exportación (RF-46, RF-47, ADR-020) ----------

/** Una sesión terminada en la lista del resumen: sin ids internos ni datos del ciclo. */
function aRespuestaRegistro(sesion) {
    const r = aRegistroDeTiempo(sesion);
    return {
        id: sesion.uuid,
        tarea: { id: r.tarea_id, titulo: r.tarea, estado: r.estado_tarea },
        inicio: r.inicio,
        fin: r.fin,
        duracion_segundos: r.duracion_segundos,
        resultado: r.resultado,
    };
}

// GET /api/v1/pomodoros?desde=&hasta=&pagina=&por_pagina= — Resumen del rango (RF-47)
// El modal «Exportar tiempos» lo usa para «12 sesiones · 5 h 0 min» antes de descargar.
export async function listar(req, res) {
    const { desde, hasta, pagina, porPagina } = req.datosValidados;
    const { sesiones, total, total_segundos } = await Sesion.listar(req.usuario.id, { desde, hasta, pagina, porPagina });
    return responderExito(res, {
        datos: sesiones.map(aRespuestaRegistro),
        meta: { desde, hasta, pagina, por_pagina: porPagina, total, total_paginas: Math.ceil(total / porPagina), total_segundos },
    });
}

// GET /api/v1/pomodoros/exportar?formato=csv|json&desde=&hasta= — El ARCHIVO (RF-46, ADR-020)
// La única respuesta de la API sin el sobre { ok, datos }: es un archivo para Excel u otro
// programa. Los errores (400, 401, 503) siguen siendo JSON con responderError.
// Un rango sin sesiones descarga el archivo con el encabezado solo (CSV) o la lista vacía (JSON).
export async function exportar(req, res) {
    const { formato, desde, hasta } = req.datosValidados;
    const sesiones = await Sesion.paraExportar(req.usuario.id, { desde, hasta });
    res.set("Cache-Control", "no-store"); // son datos personales: ni el navegador ni un proxy los guardan
    res.attachment(nombreArchivo({ desde, hasta }, formato)); // Content-Disposition: attachment; filename="…"
    if (formato === "json") {
        res.type("application/json; charset=utf-8");
        return res.send(JSON.stringify(jsonDeTiempos(sesiones, { desde, hasta, exportadoEn: new Date() }), null, 2));
    }
    res.type("text/csv; charset=utf-8");
    return res.send(csvDeTiempos(sesiones));
}
