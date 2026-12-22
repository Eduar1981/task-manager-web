// pomodoros.routes.js — RUTAS del pomodoro (iteración 11): solo método + URL + middlewares + controlador.
//
// Iniciar vive en tareas.routes.js (POST /tareas/:uuid/pomodoros), porque se inicia SOBRE
// una tarea. Aquí está lo que trabaja con la sesión misma.
// GET /pomodoros (resumen) y /pomodoros/exportar llegan en el paso 4.
//
// Como en tareas: sin sesión → 401; POST sin token CSRF → 403 (ADR-014).
// Ninguna ruta lleva validador de cuerpo: no leen el cuerpo (RN-07).

import { Router } from "express";
import { autenticar } from "../middlewares/autenticar.js";
import { verificarCsrf } from "../middlewares/verificar-csrf.js";
import { metodoNoPermitido } from "../middlewares/no-encontrado.js";
import * as pomodoros from "../controllers/pomodoros.controller.js";

const router = Router();

router.use(autenticar, verificarCsrf);

router.route("/activo")
    .get(pomodoros.activo)
    .all(metodoNoPermitido(["GET"]));

router.route("/:uuid/terminar")
    .post(pomodoros.terminar)
    .all(metodoNoPermitido(["POST"]));

export default router;
