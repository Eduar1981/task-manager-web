// app.js — Crea y configura la aplicación Express.
// No abre ningún puerto: eso lo hace server.js. Así las pruebas (etapa 8)
// pueden usar la app sin arrancar un servidor real.

import express from "express";
import apiRouter from "./routes/index.js";

const app = express();

// Convierte el cuerpo JSON de la petición en req.body.
// Límite de 1 MB (estándar de APIs §7): más grande responde 413.
app.use(express.json({ limit: "1mb" }));

// Ruta de prueba de la etapa 1 (se reemplaza por el frontend en la etapa 5B)
app.get("/", (req, res) => {
    res.send("¡Hola! Mi primer servidor con Node.js y Express");
});

// API REST
app.use("/api/v1", apiRouter);

export default app;
