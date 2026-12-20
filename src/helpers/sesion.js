// sesion.js — Crear, leer y borrar la sesión: un JWT dentro de la cookie `token` (ADR-004).
//
// Comparación con PHP:
//   PHP:  session_start(); $_SESSION['usuario_id'] = 5;
//         → PHP guarda el dato en un archivo del servidor y le da al navegador
//           solo una "ficha" (cookie PHPSESSID) para encontrarlo después.
//   Aquí: jwt.sign({ sub: uuid }, secreto)
//         → el dato viaja EN la cookie, firmado. El servidor no guarda nada:
//           en cada petición revisa la firma. Si alguien cambia el contenido,
//           la firma ya no coincide y se rechaza.
//
// El JWT se puede LEER (es base64, no está cifrado), pero no se puede FALSIFICAR
// sin el secreto. Por eso solo lleva el uuid público, nunca datos sensibles.

import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export const NOMBRE_COOKIE = "token";

// Se fija el algoritmo: así nadie puede enviar un token con "alg": "none"
// o con otro algoritmo y hacer que el servidor lo acepte.
const ALGORITMO = "HS256";

/**
 * Opciones de la cookie de sesión (RNF-04). Las mismas para crearla y para
 * borrarla: el navegador solo la borra si coinciden el nombre, la ruta y el dominio.
 */
const opcionesCookie = () => ({
    httpOnly: true, // el JavaScript de la página NO puede leerla (protege de XSS)
    sameSite: "strict", // el navegador no la envía si la petición viene de otro sitio
    secure: env.esProduccion, // solo por HTTPS en producción (en local no hay HTTPS)
    path: "/",
});

/** Firma el JWT del usuario y lo guarda en la cookie. Cookie y token vencen juntos (SDD §7). */
export function iniciarSesion(res, usuario) {
    const token = jwt.sign({ sub: usuario.uuid }, env.sesion.secreto, {
        algorithm: ALGORITMO,
        expiresIn: env.sesion.segundos,
    });
    res.cookie(NOMBRE_COOKIE, token, { ...opcionesCookie(), maxAge: env.sesion.segundos * 1000 });
}

/** Borra la cookie de sesión (logout o sesión inválida). */
export function cerrarSesion(res) {
    res.clearCookie(NOMBRE_COOKIE, opcionesCookie());
}

/**
 * Revisa el token de la cookie.
 * @returns {{uuid:string}|{error:"sin_sesion"|"expirada"|"invalida"}}
 */
export function leerSesion(req) {
    const token = req.cookies?.[NOMBRE_COOKIE];
    if (!token) return { error: "sin_sesion" };
    try {
        const { sub } = jwt.verify(token, env.sesion.secreto, { algorithms: [ALGORITMO] });
        if (typeof sub !== "string") return { error: "invalida" };
        return { uuid: sub };
    } catch (error) {
        return { error: error.name === "TokenExpiredError" ? "expirada" : "invalida" };
    }
}
