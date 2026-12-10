// index.js — Agrupa todas las rutas de la API bajo /api/v1 (estándar de APIs §2).

import { Router } from "express";
import paquete from "../../package.json" with { type: "json" };
import { responderExito } from "../helpers/respuestas.js";
import tareasRouter from "./tareas.routes.js";

const router = Router();

// GET /api/v1/salud — ¿El servicio está arriba? Sin datos internos (estándar de APIs §10).
// En la etapa 6 también verificará la base de datos (503 si no responde).
router.get("/salud", (req, res) => {
    responderExito(res, { datos: { estado: "en_linea", version: paquete.version } });
});

router.use("/tareas", tareasRouter);

export default router;
