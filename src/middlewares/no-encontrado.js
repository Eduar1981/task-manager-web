// no-encontrado.js — Respuestas para rutas de la API que no existen (404)
// o que existen pero no aceptan ese método (405).

import { responderError } from "../helpers/respuestas.js";
import { enviarPaginaError } from "./paginas-error.js";

// Va al final de /api/v1 y de /api: ninguna ruta coincidió.
//
// Negociación de contenido (ADR-016): la cabecera Accept dice qué formato prefiere
// quien pregunta. El navegador, al abrir una dirección, envía "text/html,…";
// fetch, curl y otros programas envían "*/*" (cualquiera). req.accepts() elige
// el primero de la lista que el cliente acepta: con "*/*" gana "json".
// Así una persona ve la página 404 de Enfoque y los programas siguen recibiendo JSON.
export function rutaNoEncontrada(req, res) {
    res.vary("Accept"); // la respuesta cambia según Accept: que ninguna caché las confunda
    if (req.accepts(["json", "html"]) === "html") {
        return enviarPaginaError(res, 404, "404.html", "No encontramos esta página.");
    }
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
