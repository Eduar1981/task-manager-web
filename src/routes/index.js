// index.js — Agrupa todas las rutas de la API bajo /api/v1 (estándar de APIs §2).

import { Router } from "express";
import paquete from "../../package.json" with { type: "json" };
import { responderExito } from "../helpers/respuestas.js";
import { metodoNoPermitido, rutaNoEncontrada } from "../middlewares/noEncontrado.js";
import tareasRouter from "./tareas.routes.js";

const router = Router();

// GET /api/v1/salud — ¿El servicio está arriba? Sin datos internos (estándar de APIs §10).
// En la etapa 6 también verificará la base de datos (503 si no responde).
router.route("/salud")
    .get((req, res) => {
        responderExito(res, { datos: { estado: "en_linea", version: paquete.version } });
    })
    .all(metodoNoPermitido(["GET"]));

router.use("/tareas", tareasRouter);

// Ninguna ruta de la API coincidió → 404 en JSON (no la página HTML de Express).
router.use(rutaNoEncontrada);

export default router;
