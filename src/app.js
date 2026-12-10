// app.js — Crea y configura la aplicación Express.
// No abre ningún puerto: eso lo hace server.js. Así las pruebas (etapa 8)
// pueden usar la app sin arrancar un servidor real.
//
// El ORDEN de los app.use importa: Express ejecuta los middlewares de arriba abajo.

import express from "express";
import apiRouter from "./routes/index.js";
import { exigirJson } from "./middlewares/exigirJson.js";
import { manejarErrores } from "./middlewares/manejarErrores.js";
import { rutaNoEncontrada } from "./middlewares/noEncontrado.js";

const app = express();

// No anunciar "X-Powered-By: Express" (da pistas a un atacante).
app.disable("x-powered-by");

// Ruta de prueba de la etapa 1 (se reemplaza por el frontend en la etapa 5B)
app.get("/", (req, res) => {
    res.send("¡Hola! Mi primer servidor con Node.js y Express");
});

// API REST:
// 1. exigirJson   → rechaza cuerpos que no son JSON (415)
// 2. express.json → convierte el cuerpo en req.body (máx. 1 MB; si está mal formado lanza un error)
// 3. apiRouter    → rutas, y al final 404 en JSON
app.use("/api/v1", exigirJson, express.json({ limit: "1mb" }), apiRouter);

// Cualquier /api/... fuera de /api/v1 (ej. /api/tareas sin versión) responde 404 en JSON.
app.use("/api", rutaNoEncontrada);

// Manejo centralizado de errores: SIEMPRE al final (4 parámetros).
app.use(manejarErrores);

export default app;
