// exigir-json.js — La API solo acepta cuerpos en JSON (estándar de APIs §7).
// Si una petición POST/PATCH trae cuerpo en otro formato (formulario, texto…)
// responde 415 en lugar de ignorarlo en silencio.

import { responderError } from "../helpers/respuestas.js";

const METODOS_CON_CUERPO = ["POST", "PUT", "PATCH"];

export function exigirJson(req, res, next) {
    const traeCuerpo =
        Number(req.headers["content-length"] ?? 0) > 0 || req.headers["transfer-encoding"] !== undefined;

    if (METODOS_CON_CUERPO.includes(req.method) && traeCuerpo && !req.is("application/json")) {
        return responderError(res, 415, "Envía los datos en formato JSON (Content-Type: application/json).");
    }
    next();
}

/**
 * Exige Content-Type: application/json AUNQUE la petición no traiga cuerpo (POST /auth/demo).
 *
 * POST /auth/demo no lleva token CSRF: quien llega todavía no tiene sesión. Sin esta regla, un
 * formulario escondido en otro sitio podría enviarlo y dejar al visitante dentro de una demo
 * sin que lo pidiera (la cookie se guarda aunque la petición venga de otro sitio). Un formulario
 * HTML no puede enviar application/json, y un fetch de otro sitio con ese tipo necesita el
 * permiso CORS previo, que esta API no da. Así solo la propia página puede crear una demo.
 */
export function exigirTipoJson(req, res, next) {
    if (req.is("application/json")) return next();
    return responderError(res, 415, "Envía los datos en formato JSON (Content-Type: application/json).");
}
