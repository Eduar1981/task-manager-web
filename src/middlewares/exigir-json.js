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
