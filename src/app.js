// app.js — Crea y configura la aplicación Express.
// No abre ningún puerto: eso lo hace server.js. Así las pruebas (etapa 8)
// pueden usar la app sin arrancar un servidor real.

import express from "express";

const app = express();

// Primera ruta de prueba
app.get("/", (req, res) => {
    res.send("¡Hola! Mi primer servidor con Node.js y Express");
});

export default app;
