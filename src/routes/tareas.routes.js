// tareas.routes.js — CRUD de tareas con datos EN MEMORIA (etapas 2 y 3).
//
// Comparación con PHP: en PHP cada petición empieza "desde cero" y un arreglo
// se pierde al terminar el script. En Node el proceso sigue vivo, así que este
// arreglo se conserva entre peticiones… hasta que se reinicia el servidor.
// En la etapa 6 el arreglo se reemplaza por MySQL.
//
// Etapa 3: la validación vive en validators/tarea.validator.js y se aplica con
// el middleware validar(); las rutas reciben req.datosValidados ya limpios.
//
// Pendiente por etapa:
//   4 → separar en controlador y modelo (MVC).
//   7 → el usuario sale de la sesión (hoy es fijo: USUARIO_DEMO_ID).

import { Router } from "express";
import { randomUUID } from "node:crypto";
import { responderExito, responderError } from "../helpers/respuestas.js";
import { fechaHoraColombia, hoyColombia } from "../helpers/fechas.js";
import { validar } from "../middlewares/validar.js";
import { metodoNoPermitido } from "../middlewares/noEncontrado.js";
import {
    validarCrear,
    validarEditar,
    validarFiltrosLista,
    revisarRangoFechas,
} from "../validators/tarea.validator.js";

const router = Router();

// Hasta la etapa 7 no hay login: todas las tareas son de este usuario.
// Ya se filtra por usuario para que la regla de propiedad (RN-01) exista desde hoy.
const USUARIO_DEMO_ID = 1;

const NO_ENCONTRADA = "No encontramos esa tarea.";

// Misma forma que la tabla `tareas` (03-sdd.md §4.2).
/** @type {Array<{id:number, uuid:string, usuario_id:number, titulo:string, descripcion:string|null, prioridad:string, fecha_inicio:string, fecha_fin_estimada:string|null, completada:boolean, completada_en:Date|null, estado:"activo"|"inactivo", creado_en:Date, actualizado_en:Date|null}>} */
const tareas = [];
let siguienteId = 1;

/** RN-05: vencida = pendiente y ya pasó la fecha fin estimada (en hora de Colombia). */
function estaVencida(tarea, hoy = hoyColombia()) {
    return !tarea.completada && tarea.fecha_fin_estimada !== null && tarea.fecha_fin_estimada < hoy;
}

/** Campos permitidos en la salida: nunca se exponen id interno, usuario_id ni estado. */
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

/** Busca una tarea activa del usuario. Inexistente, inactiva o ajena → undefined (404 igual en los tres casos). */
function buscarTarea(uuid, usuarioId) {
    return tareas.find(
        (t) => t.uuid === uuid && t.usuario_id === usuarioId && t.estado === "activo"
    );
}

/**
 * RF-18 (ADR-013): pendientes primero; luego por fecha fin estimada (las que no
 * tienen van al final de su grupo); luego por fecha de inicio; luego las más antiguas.
 */
function compararTareas(a, b) {
    if (a.completada !== b.completada) return a.completada ? 1 : -1;
    if (a.fecha_fin_estimada !== b.fecha_fin_estimada) {
        if (a.fecha_fin_estimada === null) return 1;
        if (b.fecha_fin_estimada === null) return -1;
        return a.fecha_fin_estimada < b.fecha_fin_estimada ? -1 : 1;
    }
    if (a.fecha_inicio !== b.fecha_inicio) return a.fecha_inicio < b.fecha_inicio ? -1 : 1;
    return a.id - b.id;
}

// ---------- Acciones ----------

// GET /api/v1/tareas?completada=true|false&pagina=1&por_pagina=20 — Listar (RF-11, RF-12, RF-18, RF-19)
function listar(req, res) {
    const { completada, pagina, porPagina } = req.datosValidados;

    const delUsuario = tareas
        .filter((t) => t.usuario_id === USUARIO_DEMO_ID && t.estado === "activo")
        .filter((t) => completada === undefined || t.completada === completada)
        .sort(compararTareas);

    const total = delUsuario.length;
    const inicio = (pagina - 1) * porPagina;

    return responderExito(res, {
        datos: delUsuario.slice(inicio, inicio + porPagina).map(aRespuesta),
        meta: { pagina, por_pagina: porPagina, total, total_paginas: Math.ceil(total / porPagina) },
    });
}

// GET /api/v1/tareas/:uuid — Ver detalle (RF-13, RF-17)
function verDetalle(req, res) {
    const tarea = buscarTarea(req.params.uuid, USUARIO_DEMO_ID);
    if (!tarea) return responderError(res, 404, NO_ENCONTRADA);
    return responderExito(res, { datos: aRespuesta(tarea) });
}

// POST /api/v1/tareas — Crear (RF-10, RF-20 a RF-24)
function crear(req, res) {
    // Solo campos validados: el cliente nunca envía id, usuario_id, estado ni completada.
    const tarea = {
        id: siguienteId++,
        uuid: randomUUID(),
        usuario_id: USUARIO_DEMO_ID,
        ...req.datosValidados,
        completada: false, // RN-03: toda tarea nueva nace pendiente
        completada_en: null,
        estado: "activo", // explícito, aunque sea el valor por defecto (estándar BD §3)
        creado_en: new Date(),
        actualizado_en: null,
    };
    tareas.push(tarea);

    return responderExito(res, { status: 201, mensaje: "Tarea creada.", datos: aRespuesta(tarea) });
}

// PATCH /api/v1/tareas/:uuid — Editar, completar o reabrir (RF-14, RF-15, RF-17)
function editar(req, res) {
    const tarea = buscarTarea(req.params.uuid, USUARIO_DEMO_ID);
    if (!tarea) return responderError(res, 404, NO_ENCONTRADA);

    const cambios = req.datosValidados;

    // El rango se revisa con los valores que quedarían después del cambio.
    const inicio = cambios.fecha_inicio ?? tarea.fecha_inicio;
    const fin = "fecha_fin_estimada" in cambios ? cambios.fecha_fin_estimada : tarea.fecha_fin_estimada;
    const errorRango = revisarRangoFechas(inicio, fin);
    if (errorRango) {
        const campo = "fecha_fin_estimada" in cambios ? "fecha_fin_estimada" : "fecha_inicio";
        const texto = campo === "fecha_inicio"
            ? `No puede ser posterior a la fecha fin estimada (${fin}).`
            : errorRango;
        return responderError(res, 400, "Revisa los datos marcados.", { [campo]: texto });
    }

    // ADR-013: el cierre real se guarda al completar y se borra al reabrir.
    if (cambios.completada === true && !tarea.completada) tarea.completada_en = new Date();
    if (cambios.completada === false) tarea.completada_en = null;

    Object.assign(tarea, cambios);
    tarea.actualizado_en = new Date();

    const campos = Object.keys(cambios);
    let mensaje = "Tarea actualizada.";
    if (campos.length === 1 && campos[0] === "completada") {
        mensaje = tarea.completada ? "Tarea completada." : "Tarea marcada como pendiente.";
    }
    return responderExito(res, { mensaje, datos: aRespuesta(tarea) });
}

// DELETE /api/v1/tareas/:uuid — Eliminar (RF-16): eliminación LÓGICA (ADR-010).
function eliminar(req, res) {
    const tarea = buscarTarea(req.params.uuid, USUARIO_DEMO_ID);
    if (!tarea) return responderError(res, 404, NO_ENCONTRADA);

    tarea.estado = "inactivo";
    tarea.actualizado_en = new Date();
    return responderExito(res, { mensaje: "Tarea eliminada." });
}

// ---------- Rutas ----------
// .all() al final: si la URL existe pero el método no, responde 405 con la cabecera Allow.

router.route("/")
    .get(validar(validarFiltrosLista, "query"), listar)
    .post(validar(validarCrear), crear)
    .all(metodoNoPermitido(["GET", "POST"]));

router.route("/:uuid")
    .get(verDetalle)
    .patch(validar(validarEditar), editar)
    .delete(eliminar)
    .all(metodoNoPermitido(["GET", "PATCH", "DELETE"]));

export default router;
