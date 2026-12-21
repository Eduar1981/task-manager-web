// verificar-csrf.js — Exige el token CSRF en las peticiones que cambian datos (ADR-014, RNF-20).
//
// Va DESPUÉS de autenticar (necesita req.usuario). GET, HEAD y OPTIONS solo leen,
// así que pasan sin token. POST, PATCH y DELETE necesitan la cabecera X-CSRF-Token
// igual a la cookie csrf_token y con la firma del usuario; si no, 403.
//
// Comparación con PHP: el if ($_POST['csrf_token'] !== $_SESSION['csrf_token']) { http_response_code(403); exit; }
// que se pone en cada formulario, aquí escrito una sola vez.

import { responderError } from "../helpers/respuestas.js";
import { revisarCsrf } from "../helpers/sesion.js";
import * as LogAcceso from "../models/log-acceso.model.js";

const SOLO_LECTURA = new Set(["GET", "HEAD", "OPTIONS"]);

export async function verificarCsrf(req, res, next) {
    if (SOLO_LECTURA.has(req.method)) return next();

    const motivo = revisarCsrf(req, req.usuario);
    if (!motivo) return next();

    await LogAcceso.registrar(req, {
        evento: LogAcceso.EVENTOS.accesoDenegado,
        usuarioId: req.usuario.id,
        detalle: `CSRF: ${motivo} (${req.method} ${req.originalUrl})`,
    });
    return responderError(res, 403, "Tu sesión no es válida. Recarga la página.");
}
