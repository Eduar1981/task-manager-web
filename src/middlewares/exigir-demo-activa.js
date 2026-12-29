// exigir-demo-activa.js — POST /auth/demo solo responde con DEMO_ACTIVA=true (iteración 9).
//
// Apagada por defecto en todos los entornos: la demo se enciende a propósito, en el .env de
// Hostinger, cuando esté lista. Va PRIMERO en la ruta, como exigirRegistroAbierto (ADR-023):
// con la demo apagada no se gasta el límite de nadie ni se consulta la base.
//
// En PHP sería un "if (!DEMO_ACTIVA) { http_response_code(403); exit; }" al inicio de demo.php.

import { env } from "../config/env.js";
import { responderError } from "../helpers/respuestas.js";

export const DEMO_APAGADA = "La demo no está disponible en esta versión.";

export function exigirDemoActiva(req, res, next) {
    if (env.demo.activa) return next();
    return responderError(res, 403, DEMO_APAGADA);
}
