// configuracion.controller.js — Qué permite esta instalación, para las pantallas públicas (ADR-023).
//
// login.html y registro.html lo piden antes de mostrar el enlace «Regístrate» o el formulario;
// demo_activa (iteración 9) dirá si se muestra «Probar la demo».
// Solo datos públicos: nunca secretos, la base, el entorno ni los límites de la demo.

import { env } from "../config/env.js";
import { responderExito } from "../helpers/respuestas.js";

// GET /api/v1/configuracion — RF-53
export function publica(req, res) {
    return responderExito(res, { datos: { registro_abierto: env.registroAbierto, demo_activa: env.demo.activa } });
}
