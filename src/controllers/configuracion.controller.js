// configuracion.controller.js — Qué permite esta instalación, para las pantallas públicas (ADR-023).
//
// login.html y registro.html lo piden antes de mostrar el enlace «Regístrate» o el formulario;
// demo_activa (iteración 9) dice si se muestra «Probar la demo», y demo_duracion_segundos cuánto
// dura, para la ayuda «…que se borra en 2 horas» (paso 5). Con la demo apagada es null.
// Solo datos públicos: nunca secretos, la base, el entorno ni los límites de la demo.

import { env } from "../config/env.js";
import { responderExito } from "../helpers/respuestas.js";

// GET /api/v1/configuracion — RF-53, RF-55
export function publica(req, res) {
    return responderExito(res, {
        datos: {
            registro_abierto: env.registroAbierto,
            demo_activa: env.demo.activa,
            demo_duracion_segundos: env.demo.activa ? env.demo.segundos : null,
        },
    });
}
