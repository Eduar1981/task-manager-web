// manejar-errores.js — Manejo centralizado de errores (SDD §8, RNF-07).
// Express reconoce un middleware de errores porque recibe 4 parámetros.
// En Express 5, si una ruta (incluso async) lanza un error, llega aquí solo.
//
// Regla: el usuario recibe un mensaje claro y sin detalles técnicos;
// el detalle (stack) va a storage/logs/ con registrarError.

import { responderError } from "../helpers/respuestas.js";
import { registrarError } from "../helpers/registrar-error.js";
import { enviarPaginaError } from "./paginas-error.js";

// Errores conocidos que genera express.json() (body-parser): no son fallas del servidor.
const ERRORES_DE_ENTRADA = {
    "entity.parse.failed": [400, "El cuerpo de la petición no es un JSON válido. Revisa comillas, comas y llaves."],
    "entity.too.large": [413, "Los datos enviados superan el tamaño máximo permitido (1 MB)."],
    "encoding.unsupported": [415, "La codificación de la petición no es compatible. Usa UTF-8."],
    "charset.unsupported": [415, "La codificación de la petición no es compatible. Usa UTF-8."],
};

// Etapa 6: errores de la base de datos (mysql2 los marca con `code`).
// La base caída o mal configurada no es culpa del usuario ni un "error inesperado":
// el servicio no está disponible por ahora (503). Se registran igual en el log,
// porque alguien tiene que revisarlos; el cliente nunca ve el código ni el mensaje de MySQL.
const BASE_NO_DISPONIBLE = new Set([
    "ECONNREFUSED", "ETIMEDOUT", "ENOTFOUND", "PROTOCOL_CONNECTION_LOST",
    "ER_ACCESS_DENIED_ERROR", "ER_DBACCESS_DENIED_ERROR", "ER_BAD_DB_ERROR", "ER_CON_COUNT_ERROR",
]);
const MENSAJE_NO_DISPONIBLE = "El servicio no está disponible en este momento. Intenta de nuevo en unos minutos.";

// Dos operaciones cambiaron los mismos datos al mismo tiempo (SDD §4.6). La base deshizo la
// transacción que perdió; la app hace ROLLBACK y no guardó nada a medias. No es un fallo del
// servidor ni culpa del usuario: repetir la operación funciona. Se compara por errno (como el
// CHECK, 4025): es el número de MariaDB, el mismo en todas sus versiones.
//   1020 ER_CHECKREAD: con innodb_snapshot_isolation = ON, la fila cambió después de leerla.
//   1213 ER_LOCK_DEADLOCK: dos transacciones se esperaban una a la otra.
// Se registran igual en el log: si se repiten, hará falta reintentar en el servidor.
const CONFLICTO_SIMULTANEO = new Set([1020, 1213]);
const MENSAJE_CONFLICTO = "Otra operación cambió estos datos al mismo tiempo. Intenta de nuevo.";

// eslint-disable-next-line no-unused-vars
export function manejarErrores(error, req, res, next) {
    // Si ya se empezó a enviar la respuesta, se deja que Express cierre la conexión.
    if (res.headersSent) return next(error);

    let status = 500;
    let mensaje = "Ocurrió un error inesperado. Intenta de nuevo en unos minutos.";

    const conocido = ERRORES_DE_ENTRADA[error?.type];
    if (conocido) {
        [status, mensaje] = conocido;
    } else if (error?.code === "ER_DUP_ENTRY") {
        // Un índice UNIQUE rechazó el dato (estándar de BD §1.1). Respaldo: el
        // validador debería detectarlo antes con un mensaje propio del campo.
        status = 409;
        mensaje = "Ya existe un registro con esos datos.";
    } else if (CONFLICTO_SIMULTANEO.has(error?.errno)) {
        registrarError(error, req);
        status = 409;
        mensaje = MENSAJE_CONFLICTO;
    } else if (BASE_NO_DISPONIBLE.has(error?.code)) {
        registrarError(error, req);
        status = 503;
        mensaje = MENSAJE_NO_DISPONIBLE;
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
