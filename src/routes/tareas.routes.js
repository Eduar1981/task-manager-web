// tareas.routes.js — CRUD de tareas con datos EN MEMORIA (etapa 2).
//
// Comparación con PHP: en PHP cada petición empieza "desde cero" y un arreglo
// se pierde al terminar el script. En Node el proceso sigue vivo, así que este
// arreglo se conserva entre peticiones… hasta que se reinicia el servidor.
// En la etapa 6 el arreglo se reemplaza por MySQL.
//
// Pendiente por etapa:
//   3 → validación completa de campos (RF-20 a RF-24) y manejo centralizado de errores.
//   4 → separar en controlador y modelo (MVC).
//   7 → el usuario sale de la sesión (hoy es fijo: USUARIO_DEMO_ID).

import { Router } from "express";
import { randomUUID } from "node:crypto";
import { responderExito, responderError } from "../helpers/respuestas.js";
import { fechaHoraColombia } from "../helpers/fechas.js";

const router = Router();

// Hasta la etapa 7 no hay login: todas las tareas son de este usuario.
// Ya se filtra por usuario para que la regla de propiedad (RN-01) exista desde hoy.
const USUARIO_DEMO_ID = 1;

const POR_PAGINA_DEFECTO = 20;
const POR_PAGINA_MAXIMO = 100;
const NO_ENCONTRADA = "No encontramos esa tarea.";

// Misma forma que la tabla `tareas` (03-sdd.md §4).
/** @type {Array<{id:number, uuid:string, usuario_id:number, titulo:string, descripcion:string|null, prioridad:string, fecha_limite:string|null, completada:boolean, estado:"activo"|"inactivo", creado_en:Date, actualizado_en:Date|null}>} */
const tareas = [];
let siguienteId = 1;

/** Campos permitidos en la salida: nunca se exponen id interno, usuario_id ni estado. */
function aRespuesta(tarea) {
    return {
        id: tarea.uuid,
        titulo: tarea.titulo,
        descripcion: tarea.descripcion,
        prioridad: tarea.prioridad,
        fecha_limite: tarea.fecha_limite,
        completada: tarea.completada,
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

/** RF-18: pendientes primero; luego por fecha límite (sin fecha al final, propuesta PA-11); luego las más antiguas. */
function compararTareas(a, b) {
    if (a.completada !== b.completada) return a.completada ? 1 : -1;
    if (a.fecha_limite !== b.fecha_limite) {
        if (a.fecha_limite === null) return 1;
        if (b.fecha_limite === null) return -1;
        return a.fecha_limite < b.fecha_limite ? -1 : 1;
    }
    return a.id - b.id;
}

/** Lee un entero positivo de la query string. Devuelve null si no es válido. */
function enteroPositivo(valor) {
    if (typeof valor !== "string" || !/^\d+$/.test(valor)) return null;
    const numero = Number(valor);
    return numero >= 1 ? numero : null;
}

const PARAMETROS_LISTA = ["completada", "pagina", "por_pagina"];

// GET /api/v1/tareas?completada=true|false&pagina=1&por_pagina=20 — Listar (RF-11, RF-12, RF-18)
router.get("/", (req, res) => {
    const errores = {};

    for (const nombre of Object.keys(req.query)) {
        if (!PARAMETROS_LISTA.includes(nombre)) errores[nombre] = "Este filtro no existe.";
    }

    let filtroCompletada;
    if (req.query.completada !== undefined) {
        if (req.query.completada === "true") filtroCompletada = true;
        else if (req.query.completada === "false") filtroCompletada = false;
        else errores.completada = "Usa true (completadas) o false (pendientes).";
    }

    let pagina = 1;
    if (req.query.pagina !== undefined) {
        pagina = enteroPositivo(req.query.pagina);
        if (pagina === null) errores.pagina = "Debe ser un número entero mayor o igual a 1.";
    }

    let porPagina = POR_PAGINA_DEFECTO;
    if (req.query.por_pagina !== undefined) {
        porPagina = enteroPositivo(req.query.por_pagina);
        if (porPagina === null) errores.por_pagina = "Debe ser un número entero mayor o igual a 1.";
        else porPagina = Math.min(porPagina, POR_PAGINA_MAXIMO);
    }

    if (Object.keys(errores).length > 0) {
        return responderError(res, 400, "Revisa los filtros de la lista.", errores);
    }

    const delUsuario = tareas
        .filter((t) => t.usuario_id === USUARIO_DEMO_ID && t.estado === "activo")
        .filter((t) => filtroCompletada === undefined || t.completada === filtroCompletada)
        .sort(compararTareas);

    const total = delUsuario.length;
    const inicio = (pagina - 1) * porPagina;
    const paginaActual = delUsuario.slice(inicio, inicio + porPagina);

    return responderExito(res, {
        datos: paginaActual.map(aRespuesta),
        meta: {
            pagina,
            por_pagina: porPagina,
            total,
            total_paginas: Math.ceil(total / porPagina),
        },
    });
});

// GET /api/v1/tareas/:uuid — Ver detalle (RF-13, RF-17)
router.get("/:uuid", (req, res) => {
    const tarea = buscarTarea(req.params.uuid, USUARIO_DEMO_ID);
    if (!tarea) return responderError(res, 404, NO_ENCONTRADA);
    return responderExito(res, { datos: aRespuesta(tarea) });
});

// POST /api/v1/tareas — Crear (RF-10)
router.post("/", (req, res) => {
    // En Express 5, si la petición no trae JSON, req.body es undefined.
    const cuerpo = req.body ?? {};

    // Validación mínima de la etapa 2; la completa (límites, prioridad, fecha) llega en la etapa 3.
    if (typeof cuerpo.titulo !== "string" || cuerpo.titulo.trim() === "") {
        return responderError(res, 400, "Revisa los datos marcados.", {
            titulo: "El título es obligatorio.",
        });
    }

    // Solo se toman los campos permitidos: el cliente nunca envía id, usuario_id ni estado.
    const tarea = {
        id: siguienteId++,
        uuid: randomUUID(),
        usuario_id: USUARIO_DEMO_ID,
        titulo: cuerpo.titulo.trim(),
        descripcion: cuerpo.descripcion ?? null,
        prioridad: cuerpo.prioridad ?? "media", // RN-03
        fecha_limite: cuerpo.fecha_limite ?? null,
        completada: false, // RN-03: toda tarea nueva nace pendiente
        estado: "activo", // explícito, aunque sea el valor por defecto (estándar BD §3)
        creado_en: new Date(),
        actualizado_en: null,
    };
    tareas.push(tarea);

    return responderExito(res, { status: 201, mensaje: "Tarea creada.", datos: aRespuesta(tarea) });
});

const CAMPOS_EDITABLES = ["titulo", "descripcion", "prioridad", "fecha_limite", "completada"];

// PATCH /api/v1/tareas/:uuid — Editar y completar/reabrir (RF-14, RF-15, RF-17)
// PATCH cambia solo los campos enviados.
router.patch("/:uuid", (req, res) => {
    const tarea = buscarTarea(req.params.uuid, USUARIO_DEMO_ID);
    if (!tarea) return responderError(res, 404, NO_ENCONTRADA);

    const cuerpo = req.body ?? {};
    const enviados = CAMPOS_EDITABLES.filter((campo) => cuerpo[campo] !== undefined);
    if (enviados.length === 0) {
        return responderError(res, 400, "No enviaste ningún dato para cambiar.");
    }

    const errores = {};
    if (enviados.includes("titulo") && (typeof cuerpo.titulo !== "string" || cuerpo.titulo.trim() === "")) {
        errores.titulo = "El título es obligatorio.";
    }
    if (enviados.includes("completada") && typeof cuerpo.completada !== "boolean") {
        errores.completada = "Usa true o false.";
    }
    if (Object.keys(errores).length > 0) {
        return responderError(res, 400, "Revisa los datos marcados.", errores);
    }

    for (const campo of enviados) {
        tarea[campo] = campo === "titulo" ? cuerpo.titulo.trim() : cuerpo[campo];
    }
    tarea.actualizado_en = new Date();

    let mensaje = "Tarea actualizada.";
    if (enviados.length === 1 && enviados[0] === "completada") {
        mensaje = tarea.completada ? "Tarea completada." : "Tarea marcada como pendiente.";
    }

    return responderExito(res, { mensaje, datos: aRespuesta(tarea) });
});

// DELETE /api/v1/tareas/:uuid — Eliminar (RF-16): eliminación LÓGICA (ADR-010).
// La tarea no se borra: pasa a estado "inactivo" y deja de aparecer.
router.delete("/:uuid", (req, res) => {
    const tarea = buscarTarea(req.params.uuid, USUARIO_DEMO_ID);
    if (!tarea) return responderError(res, 404, NO_ENCONTRADA);

    tarea.estado = "inactivo";
    tarea.actualizado_en = new Date();

    return responderExito(res, { mensaje: "Tarea eliminada." });
});

export default router;
