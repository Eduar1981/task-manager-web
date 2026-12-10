// noEncontrado.js — Respuestas JSON para rutas de la API que no existen (404)
// o que existen pero no aceptan ese método (405).

import { responderError } from "../helpers/respuestas.js";

/** Va al final de /api/v1: ninguna ruta coincidió. */
export function rutaNoEncontrada(req, res) {
    return responderError(res, 404, "La ruta solicitada no existe.");
}

/**
 * Va con .all() al final de cada ruta: la URL existe, pero el método no.
 * Devuelve la cabecera Allow con los métodos permitidos (lo exige HTTP para el 405).
 */
export function metodoNoPermitido(permitidos) {
    return (req, res) => {
        res.set("Allow", permitidos.join(", "));
        return responderError(res, 405, `Esta ruta solo acepta: ${permitidos.join(", ")}.`);
    };
}
