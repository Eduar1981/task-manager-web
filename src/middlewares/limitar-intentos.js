// limitar-intentos.js — Límite de intentos contra la fuerza bruta (RNF-06, SDD §6, etapa 7).
//
// Decidido por Eduar el 2026-12-19:
//   - Login: 5 intentos FALLIDOS cada 15 minutos por IP + correo. Los exitosos no cuentan,
//     así quien se equivoca una o dos veces y luego acierta empieza de cero.
//   - Registro: 5 cuentas creadas por hora por IP.
// Al superarlo: 429 con la cabecera Retry-After (segundos que faltan) y, en el login,
// un registro cuenta_bloqueada en log_accesos.
//
// Los contadores viven en la memoria del proceso: sirve porque la app corre en un solo
// proceso (local y Hostinger). Si se reinicia el servidor, se reinician los contadores.
//
// En PHP no viene incluido: se haría con una tabla de intentos o con fail2ban en el servidor.

import { rateLimit, ipKeyGenerator } from "express-rate-limit";
import { env } from "../config/env.js";
import { responderError } from "../helpers/respuestas.js";
import * as LogAcceso from "../models/log-acceso.model.js";

const MINUTO = 60 * 1000;

const correoDe = (req) => (typeof req.body?.correo === "string" ? req.body.correo.trim().toLowerCase().slice(0, 150) : "");

const minutos = (n) => `${n} ${n === 1 ? "minuto" : "minutos"}`;
const minutosQueFaltan = (req) => Math.max(1, Math.ceil((req.rateLimit.resetTime - Date.now()) / MINUTO));

/** 429 en el formato de la API, diciendo cuánto falta en minutos. */
function demasiados(req, res) {
    return responderError(res, 429, `Demasiados intentos. Espera ${minutos(minutosQueFaltan(req))} e intenta de nuevo.`);
}

/** El 429 de la demo: lo usan el límite en memoria (abajo) y el conteo en la base (auth.controller). */
export const demasiadasDemos = (minutosRestantes) => `Ya creaste varias demos. Espera ${minutos(minutosRestantes)}.`;

const comunes = {
    // Cabeceras RateLimit estándar (borrador IETF), sin las antiguas X-RateLimit-*.
    standardHeaders: "draft-8",
    legacyHeaders: false,
};

export const limitarLogin = rateLimit({
    ...comunes,
    windowMs: 15 * MINUTO,
    limit: 5,
    // Solo cuentan los fallidos (respuesta 400 o más).
    skipSuccessfulRequests: true,
    // Por IP + correo: un atacante no bloquea a otra persona desde su IP, y probar
    // muchas contraseñas para un correo queda frenado. ipKeyGenerator agrupa las IPv6
    // por red (/56): si no, bastaría con cambiar de dirección dentro de la misma red.
    keyGenerator: (req) => `${ipKeyGenerator(req.ip)}|${correoDe(req)}`,
    handler: async (req, res) => {
        // Se registra solo el primer intento bloqueado de la ventana, no cada uno.
        if (req.rateLimit.used === req.rateLimit.limit + 1) {
            await LogAcceso.registrar(req, {
                evento: LogAcceso.EVENTOS.cuentaBloqueada,
                usuarioIntentado: correoDe(req) || null,
                detalle: `${req.rateLimit.limit} intentos fallidos en 15 minutos`,
            });
        }
        return demasiados(req, res);
    },
});

export const limitarRegistro = rateLimit({
    ...comunes,
    windowMs: 60 * MINUTO,
    limit: 5,
    // Solo cuentan las cuentas CREADAS (201): equivocarse en el formulario no gasta intentos.
    skipFailedRequests: true,
    keyGenerator: (req) => ipKeyGenerator(req.ip),
    handler: demasiados,
});

// Demo (iteración 9): DEMO_POR_IP demos creadas por hora por IP (5 por defecto, Eduar 2026-12-28).
// Solo cuenta el 201: si la persona ya estaba en su demo (200) o la demo está llena (503), no gasta.
// Es la primera barrera, en memoria y sin tocar la base. La segunda cuenta los demo_creada de
// log_accesos (auth.controller.js): esa sobrevive a un reinicio del servidor.
export const limitarDemo = rateLimit({
    ...comunes,
    windowMs: 60 * MINUTO,
    limit: () => env.demo.porIp,
    requestWasSuccessful: (req, res) => res.statusCode === 201,
    skipFailedRequests: true,
    keyGenerator: (req) => ipKeyGenerator(req.ip),
    handler: (req, res) => responderError(res, 429, demasiadasDemos(minutosQueFaltan(req))),
});
