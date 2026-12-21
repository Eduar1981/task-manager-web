// paginas-error.js — Páginas de error para el NAVEGADOR (P-08, etapa 5B).
// La API (/api/...) responde sus errores en JSON (no-encontrado.js, manejar-errores.js);
// una persona que escribe mal una dirección necesita una página, no un JSON.
//
// Las páginas viven en public/errores/ y son HTML sin JavaScript: así se ven
// aunque falle cualquier otra cosa.

import { fileURLToPath } from "node:url";

const CARPETA = fileURLToPath(new URL("../../public/errores/", import.meta.url));

/**
 * Envía public/errores/<archivo> con el código HTTP indicado.
 * Si el archivo no se puede leer, responde un texto simple (nunca un error encima de otro).
 */
export function enviarPaginaError(res, status, archivo, textoRespaldo) {
    res.status(status).sendFile(archivo, { root: CARPETA }, (error) => {
        if (error && !res.headersSent) {
            res.type("text/plain; charset=utf-8").send(textoRespaldo);
        }
    });
}

/** Va al final de la app: ninguna ruta ni archivo de public/ coincidió → 404 con página. */
export function paginaNoEncontrada(req, res) {
    return enviarPaginaError(res, 404, "404.html", "No encontramos esta página.");
}
