// mantenimiento.js — Modo mantenimiento (etapa 9, P-08, estándar de despliegue §5).
//
// Mientras se actualiza la app en producción (por ejemplo, si hay que cambiar la base),
// se activa con MANTENIMIENTO=true y TODO responde 503 "volvemos en unos minutos":
//   - una persona ve la página 503 con la identidad de Enfoque;
//   - un programa (api.js, curl) recibe JSON.
// Retry-After le dice al navegador y a los buscadores cuándo volver (10 minutos).
//
// En PHP se hacía con un "if (file_exists('mantenimiento.flag'))" al inicio de index.php,
// o con una regla de Apache. Aquí es un middleware que va antes que todo lo demás.

import { env } from "../config/env.js";
import { responderError } from "../helpers/respuestas.js";
import { enviarPaginaError } from "./paginas-error.js";

const MENSAJE = "Estamos mejorando el sistema. Vuelve en unos minutos.";
const ESPERA_SEGUNDOS = 600;
// Lo que necesita la propia página 503 para verse con su estilo.
const RECURSOS_DE_LA_PAGINA = /^\/(css|img|fonts)\//;

export function mantenimiento(req, res, next) {
    if (!env.mantenimiento) return next();
    if (RECURSOS_DE_LA_PAGINA.test(req.path)) return next();

    res.set("Retry-After", String(ESPERA_SEGUNDOS));
    res.set("Cache-Control", "no-store"); // que nadie guarde el 503 y lo siga mostrando después
    if (req.path.startsWith("/api")) return responderError(res, 503, MENSAJE);
    return enviarPaginaError(res, 503, "503.html", MENSAJE);
}
