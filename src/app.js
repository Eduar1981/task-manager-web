// app.js — Crea y configura la aplicación Express.
// No abre ningún puerto: eso lo hace server.js. Así las pruebas (etapa 8)
// pueden usar la app sin arrancar un servidor real.
//
// El ORDEN de los app.use importa: Express ejecuta los middlewares de arriba abajo.

import express from "express";
import helmet from "helmet";
import compression from "compression";
import cookieParser from "cookie-parser";
import { fileURLToPath } from "node:url";
import { env } from "./config/env.js";
import apiRouter from "./routes/index.js";
import { exigirJson } from "./middlewares/exigir-json.js";
import { manejarErrores } from "./middlewares/manejar-errores.js";
import { rutaNoEncontrada } from "./middlewares/no-encontrado.js";
import { paginaNoEncontrada } from "./middlewares/paginas-error.js";
import { paginasPrivadas } from "./middlewares/paginas-privadas.js";
import { mantenimiento } from "./middlewares/mantenimiento.js";

const app = express();

// No anunciar "X-Powered-By: Express" (da pistas a un atacante).
app.disable("x-powered-by");

// Producción (SDD §6): Hostinger pone un proxy delante de la app. Sin esto, todas las
// peticiones parecerían venir de la IP del proxy: el límite de intentos bloquearía a
// todos a la vez y log_accesos guardaría siempre la misma IP. "1" = confiar solo en el
// primer proxy (el de Hostinger), no en cualquier X-Forwarded-For que mande el cliente.
if (env.esProduccion) app.set("trust proxy", 1);

// helmet agrega cabeceras de seguridad a TODAS las respuestas (etapa 5B, SDD §6).
// La más importante es la CSP (Content-Security-Policy): le dice al navegador
// de dónde puede cargar scripts, estilos, fuentes e imágenes. Con 'self' solo
// acepta archivos de nuestro propio servidor: cero CDN (ADR-008) y, si alguien
// lograra inyectar un <script> o un style="" en la página, el navegador no lo ejecuta.
app.use(
    helmet({
        contentSecurityPolicy: {
            directives: {
                "default-src": ["'self'"],
                "script-src": ["'self'"], // sin 'unsafe-eval': por eso usamos Alpine versión CSP (ADR-015)
                "style-src": ["'self'"], // sin estilos en línea: todo va en css/
                "font-src": ["'self'"],
                "img-src": ["'self'", "data:"],
                "connect-src": ["'self'"], // fetch solo hacia nuestra API
                // En local no hay HTTPS: pedir "súbete a https" rompería la carga.
                "upgrade-insecure-requests": env.esProduccion ? [] : null,
            },
        },
    }),
);

// Compresión gzip/brotli de las respuestas de texto (HTML, CSS, JS, JSON).
// Lighthouse: sin comprimir, la página pesaba ~180 KiB de texto; comprimida, ~45 KiB.
// Va antes de express.static y de la API para que comprima todo. Las fuentes .woff2
// ya vienen comprimidas y compression las deja como están.
// En PHP era mod_deflate de Apache o zlib.output_compression.
app.use(compression());

// Etapa 9: con MANTENIMIENTO=true todo responde 503 (menos el CSS, el logo y las fuentes
// que usa la propia página 503). Va antes de la sesión, las páginas y la API.
app.use(mantenimiento);

// Etapa 7: convierte la cabecera Cookie en el objeto req.cookies (en PHP: $_COOKIE).
// Ahí llega el JWT de la sesión (cookie `token`, ADR-004). Va antes de las páginas
// y de la API, porque las dos lo necesitan.
app.use(cookieParser());

// Etapa 7 (RF-35): la app sin sesión lleva al login; el login con sesión lleva a la app.
// Va ANTES de express.static para decidir antes de entregar index.html.
app.use(paginasPrivadas);

// Frontend (etapa 5B): express.static entrega los archivos de public/ tal como están.
// GET / → public/index.html, GET /css/estilos.css → public/css/estilos.css, etc.
// En PHP esto lo hacía Apache solo; en Node hay que pedírselo a Express.
app.use(express.static(fileURLToPath(new URL("../public", import.meta.url))));

// API REST:
// 1. exigirJson   → rechaza cuerpos que no son JSON (415)
// 2. express.json → convierte el cuerpo en req.body (máx. 1 MB; si está mal formado lanza un error)
// 3. apiRouter    → rutas, y al final 404 en JSON
app.use("/api/v1", exigirJson, express.json({ limit: "1mb" }), apiRouter);

// Cualquier /api/... fuera de /api/v1 (ej. /api/tareas sin versión) responde 404 en JSON.
app.use("/api", rutaNoEncontrada);

// Cualquier otra dirección que no existe (ej. /tareass) muestra la página 404 (P-08).
// Va después de express.static y de la API: solo llega aquí lo que nadie atendió.
app.use(paginaNoEncontrada);

// Manejo centralizado de errores: SIEMPRE al final (4 parámetros).
app.use(manejarErrores);

export default app;
