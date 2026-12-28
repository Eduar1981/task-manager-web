// configuracion.controller.js — Qué permite esta instalación, para las pantallas públicas (ADR-023).
//
// login.html y registro.html lo piden antes de mostrar el enlace «Regístrate» o el formulario.
// Solo datos públicos: nunca secretos, la base o el entorno. Las próximas opciones (la demo)
// se agregan aquí.

import { env } from "../config/env.js";
import { responderExito } from "../helpers/respuestas.js";

// GET /api/v1/configuracion — RF-53
export function publica(req, res) {
    return responderExito(res, { datos: { registro_abierto: env.registroAbierto } });
}
