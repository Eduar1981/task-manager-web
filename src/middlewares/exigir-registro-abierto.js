// exigir-registro-abierto.js — Cierra el registro de cuentas con REGISTRO_ABIERTO=false (ADR-023).
//
// En producción la app es una demo pública: nadie crea cuentas reales. Este middleware va
// PRIMERO en POST /auth/registro, antes del límite de intentos y del validador: con el
// registro cerrado no se gasta el límite de nadie ni se revisan datos que no se van a usar.
//
// Es la protección de verdad. Que la pantalla oculte el formulario solo ayuda a la persona;
// quien llame a la API con curl también recibe el 403.
//
// En PHP sería un "if (!REGISTRO_ABIERTO) { http_response_code(403); exit; }" al inicio de
// registro.php. Aquí es un middleware que se pone delante de la ruta.

import { env } from "../config/env.js";
import { responderError } from "../helpers/respuestas.js";

export const REGISTRO_CERRADO = "El registro de cuentas está cerrado en esta versión.";

export function exigirRegistroAbierto(req, res, next) {
    if (env.registroAbierto) return next();
    return responderError(res, 403, REGISTRO_CERRADO);
}
