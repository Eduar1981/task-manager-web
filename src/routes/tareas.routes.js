// tareas.routes.js — RUTAS de tareas (etapa 4): solo método + URL + middlewares + controlador.
//
// Este archivo es el "mapa" de la API: de un vistazo se ve qué URL existe,
// qué valida y qué función la atiende. La lógica vive en el controlador
// y los datos en el modelo.
//
// Comparación con PHP: es el archivo de rutas de un framework
// (ej. Route::get('/tareas', [TareaController::class, 'index'])).
//
// .all() al final: si la URL existe pero el método no, responde 405 con la cabecera Allow.

import { Router } from "express";
import { validar } from "../middlewares/validar.js";
import { metodoNoPermitido } from "../middlewares/noEncontrado.js";
import { validarCrear, validarEditar, validarFiltrosLista } from "../validators/tarea.validator.js";
import * as tareas from "../controllers/tareas.controller.js";

const router = Router();

router.route("/")
    .get(validar(validarFiltrosLista, "query"), tareas.listar)
    .post(validar(validarCrear), tareas.crear)
    .all(metodoNoPermitido(["GET", "POST"]));

router.route("/:uuid")
    .get(tareas.verDetalle)
    .patch(validar(validarEditar), tareas.editar)
    .delete(tareas.eliminar)
    .all(metodoNoPermitido(["GET", "PATCH", "DELETE"]));

export default router;
