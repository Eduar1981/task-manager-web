// index.js — Agrupa todas las rutas de la API bajo /api/v1 (estándar de APIs §2).

import { Router } from "express";
import paquete from "../../package.json" with { type: "json" };
import { baseDisponible } from "../config/db.js";
import { responderError, responderExito } from "../helpers/respuestas.js";
import { metodoNoPermitido, rutaNoEncontrada } from "../middlewares/no-encontrado.js";
import * as configuracion from "../controllers/configuracion.controller.js";
import authRouter from "./auth.routes.js";
import tareasRouter from "./tareas.routes.js";
import pomodorosRouter from "./pomodoros.routes.js";

const router = Router();

// GET /api/v1/salud — ¿El servicio está arriba? Sin datos internos (estándar de APIs §10).
// Etapa 6: también pregunta a la base de datos (SELECT 1). Sin base, la app no
// sirve para nada, así que responde 503 y Hostinger o un monitor lo pueden notar.
router.route("/salud")
    .get(async (req, res) => {
        if (!(await baseDisponible())) {
            return responderError(res, 503, "El servicio no está disponible en este momento. Intenta de nuevo en unos minutos.");
        }
        return responderExito(res, { datos: { estado: "en_linea", version: paquete.version } });
    })
    .all(metodoNoPermitido(["GET"]));

// GET /api/v1/configuracion — Qué permite esta instalación (RF-53, ADR-023). Público.
router.route("/configuracion")
    .get(configuracion.publica)
    .all(metodoNoPermitido(["GET"]));

router.use("/auth", authRouter);
router.use("/tareas", tareasRouter);
router.use("/pomodoros", pomodorosRouter);

// Ninguna ruta de la API coincidió → 404 en JSON (no la página HTML de Express).
router.use(rutaNoEncontrada);

export default router;
