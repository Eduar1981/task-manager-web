// manejarErrores.js — Manejo centralizado de errores (SDD §8, RNF-07).
// Express reconoce un middleware de errores porque recibe 4 parámetros.
// En Express 5, si una ruta (incluso async) lanza un error, llega aquí solo.
//
// Regla: el usuario recibe un mensaje claro y sin detalles técnicos;
// el detalle (stack) va a storage/logs/ con registrarError.

import { responderError } from "../helpers/respuestas.js";
import { registrarError } from "../helpers/registrarError.js";
import { enviarPaginaError } from "./paginasError.js";

// Errores conocidos que genera express.json() (body-parser): no son fallas del servidor.
const ERRORES_DE_ENTRADA = {
    "entity.parse.failed": [400, "El cuerpo de la petición no es un JSON válido. Revisa comillas, comas y llaves."],
    "entity.too.large": [413, "Los datos enviados superan el tamaño máximo permitido (1 MB)."],
    "encoding.unsupported": [415, "La codificación de la petición no es compatible. Usa UTF-8."],
    "charset.unsupported": [415, "La codificación de la petición no es compatible. Usa UTF-8."],
};

// eslint-disable-next-line no-unused-vars
export function manejarErrores(error, req, res, next) {
    // Si ya se empezó a enviar la respuesta, se deja que Express cierre la conexión.
    if (res.headersSent) return next(error);

    let status = 500;
    let mensaje = "Ocurrió un error inesperado. Intenta de nuevo en unos minutos.";

    const conocido = ERRORES_DE_ENTRADA[error?.type];
    if (conocido) {
        [status, mensaje] = conocido;
    } else if (error?.expose && Number(error.status) >= 400 && Number(error.status) < 500) {
        // Otros errores 4xx de librerías: se respeta el código, con un mensaje propio.
        status = Number(error.status);
        mensaje = "No pudimos procesar la petición. Revisa los datos enviados.";
    } else {
        // Error real del servidor: se guarda el detalle, el usuario no lo ve.
        registrarError(error, req);
    }

    if (req.originalUrl.startsWith("/api/")) {
        return responderError(res, status, mensaje);
    }
    // Rutas web: un error del servidor muestra la página 500 (P-08), sin detalles técnicos.
    if (status >= 500) {
        return enviarPaginaError(res, status, "500.html", mensaje);
    }
    // Otros errores web (ej. una dirección mal codificada, 400): texto simple y claro.
    return res.status(status).type("text/plain; charset=utf-8").send(mensaje);
}
