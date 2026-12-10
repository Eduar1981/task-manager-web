// respuestas.js — Formato único de respuesta JSON (estándar de APIs Shonna Tech §3).
// Todos los endpoints responden con estas dos funciones para que ninguno
// se salga del formato { ok, mensaje, datos, meta, errores }.

/**
 * Respuesta de éxito.
 * @param {import("express").Response} res
 * @param {object} opciones
 * @param {number} [opciones.status=200]
 * @param {string} [opciones.mensaje] Texto listo para mostrar al usuario
 * @param {*} [opciones.datos] Registro o lista
 * @param {object} [opciones.meta] Paginación de listas
 */
export function responderExito(res, { status = 200, mensaje, datos, meta } = {}) {
    const cuerpo = { ok: true };
    if (mensaje !== undefined) cuerpo.mensaje = mensaje;
    if (datos !== undefined) cuerpo.datos = datos;
    if (meta !== undefined) cuerpo.meta = meta;
    return res.status(status).json(cuerpo);
}

/**
 * Respuesta de error. `errores` solo se envía en errores de validación,
 * con un mensaje por campo para mostrarlo en el help text de cada campo.
 * @param {import("express").Response} res
 * @param {number} status Código HTTP (400, 404, 409…)
 * @param {string} mensaje Texto claro, sin detalles técnicos
 * @param {Record<string, string>} [errores]
 */
export function responderError(res, status, mensaje, errores) {
    const cuerpo = { ok: false, mensaje };
    if (errores !== undefined) cuerpo.errores = errores;
    return res.status(status).json(cuerpo);
}
