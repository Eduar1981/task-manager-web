// paginas-privadas.js — Quién puede abrir cada PÁGINA (etapa 7, RF-35).
//
// Va ANTES de express.static: decide antes de entregar el HTML.
//   - La app (/ o /index.html) sin sesión → redirige a /login.html, sin mostrar
//     ni un instante la lista vacía. Con la sesión vencida o alterada → página 401.
//   - Login y registro con una sesión activa → redirige a / (ya entraste).
//
// Aquí solo se revisa la FIRMA del token (rápido, sin base de datos). La cuenta
// se revisa en la API: si la desactivaron, la primera petición responde 401 y
// la interfaz lleva a la página 401.
//
// Comparación con PHP: es el if (!isset($_SESSION['usuario_id'])) { header('Location: login.php'); exit; }
// al inicio de index.php, y el contrario al inicio de login.php.

import { cerrarSesion, leerSesion } from "../helpers/sesion.js";
import { enviarPaginaError } from "./paginas-error.js";

const PAGINAS_APP = new Set(["/", "/index.html"]);
const PAGINAS_CUENTA = new Set(["/login.html", "/registro.html"]);

export function paginasPrivadas(req, res, next) {
    if (req.method !== "GET" && req.method !== "HEAD") return next();

    const esApp = PAGINAS_APP.has(req.path);
    const esCuenta = PAGINAS_CUENTA.has(req.path);
    if (!esApp && !esCuenta) return next();

    const sesion = leerSesion(req);
    // Lo que se responde depende de la cookie: los navegadores y el Service Worker no
    // deben reutilizar una respuesta guardada de otra sesión.
    res.set("Cache-Control", "no-store");

    if (esCuenta) return sesion.error ? next() : res.redirect(303, "/");

    if (sesion.error === "sin_sesion") return res.redirect(303, "/login.html");
    if (sesion.error) {
        cerrarSesion(res);
        return enviarPaginaError(res, 401, "401.html", "Tu sesión expiró. Inicia sesión de nuevo.");
    }
    next();
}
