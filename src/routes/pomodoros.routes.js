// pomodoros.routes.js — RUTAS del pomodoro (iteración 11): solo método + URL + middlewares + controlador.
//
// Iniciar vive en tareas.routes.js (POST /tareas/:uuid/pomodoros), porque se inicia SOBRE
// una tarea. Aquí está lo que trabaja con la sesión misma.
// GET /pomodoros (resumen) y /pomodoros/exportar (archivo, ADR-020) desde el paso 4.
//
// Como en tareas: sin sesión → 401; POST sin token CSRF → 403 (ADR-014).
// Ninguna ruta lleva validador de cuerpo: no leen el cuerpo (RN-07). Las dos del paso 4
// validan la query (rango de fechas, formato) y son GET: no llevan token CSRF.

import { Router } from "express";
import { autenticar } from "../middlewares/autenticar.js";
import { verificarCsrf } from "../middlewares/verificar-csrf.js";
import { metodoNoPermitido } from "../middlewares/no-encontrado.js";
import { validar } from "../middlewares/validar.js";
import { validarExportar, validarRangoSesiones } from "../validators/pomodoro.validator.js";
import * as pomodoros from "../controllers/pomodoros.controller.js";

const router = Router();

router.use(autenticar, verificarCsrf);

router.route("/")
    .get(validar(validarRangoSesiones, "query"), pomodoros.listar)
    .all(metodoNoPermitido(["GET"]));

// El archivo CSV o JSON (ADR-020): la única respuesta de la API sin el sobre { ok, datos }.
router.route("/exportar")
    .get(validar(validarExportar, "query"), pomodoros.exportar)
    .all(metodoNoPermitido(["GET"]));

router.route("/activo")
    .get(pomodoros.activo)
    .all(metodoNoPermitido(["GET"]));

router.route("/:uuid/terminar")
    .post(pomodoros.terminar)
    .all(metodoNoPermitido(["POST"]));

export default router;
