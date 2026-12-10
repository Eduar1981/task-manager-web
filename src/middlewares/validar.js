// validar.js — Middleware que ejecuta un validador antes del controlador.
// Si hay errores responde 400 con { ok:false, mensaje, errores } y la ruta no se ejecuta.
// Si todo está bien, deja los datos limpios en req.datosValidados.
//
// Uso: router.post("/", validar(validarCrear), crear)
//      router.get("/", validar(validarFiltrosLista, "query"), listar)

import { responderError } from "../helpers/respuestas.js";

export function validar(validador, origen = "body") {
    return (req, res, next) => {
        const entrada = origen === "body" ? (req.body ?? {}) : req[origen];
        const { datos, errores, mensaje } = validador(entrada);
        if (errores) {
            return responderError(res, 400, mensaje ?? "Revisa los datos marcados.", errores);
        }
        req.datosValidados = datos;
        next();
    };
}
