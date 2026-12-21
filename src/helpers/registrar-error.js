// registrar-error.js — Guarda el detalle técnico de un error en storage/logs/,
// un archivo por día: errores-AAAA-MM-DD.log (una línea JSON por error).
// El usuario nunca ve este detalle (RNF-07, estándar de backend §9).
// No se registra el cuerpo de la petición: podría traer contraseñas.

import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fechaHoraColombia, hoyColombia } from "./fechas.js";
import { env } from "../config/env.js";

const CARPETA_LOGS = path.join(import.meta.dirname, "..", "..", "storage", "logs");

export async function registrarError(error, req) {
    const entrada = {
        fecha_hora: fechaHoraColombia(new Date()),
        metodo: req?.method,
        ruta: req?.originalUrl,
        mensaje: error?.message,
        stack: error?.stack,
    };

    if (!env.esProduccion) {
        console.error("[error]", entrada.metodo, entrada.ruta, "→", entrada.mensaje);
    }

    try {
        await mkdir(CARPETA_LOGS, { recursive: true });
        await appendFile(
            path.join(CARPETA_LOGS, `errores-${hoyColombia()}.log`),
            JSON.stringify(entrada) + "\n",
            "utf8"
        );
    } catch (fallo) {
        // Si no se puede escribir el log, al menos queda en la consola.
        console.error("No se pudo escribir el log de errores:", fallo.message);
    }
}
