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

import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export const NOMBRE_COOKIE = "token";
export const NOMBRE_COOKIE_CSRF = "csrf_token";
export const CABECERA_CSRF = "x-csrf-token";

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

/**
 * Firma el JWT del usuario y lo guarda en la cookie. Cookie y token vencen juntos (SDD §7).
 * La demo (iteración 9) pasa su propia duración, DEMO_DURACION, para que venzan con la cuenta.
 */
export function iniciarSesion(res, usuario, segundos = env.sesion.segundos) {
    const token = jwt.sign({ sub: usuario.uuid }, env.sesion.secreto, {
        algorithm: ALGORITMO,
        expiresIn: segundos,
    });
    res.cookie(NOMBRE_COOKIE, token, { ...opcionesCookie(), maxAge: segundos * 1000 });
    entregarCsrf(res, usuario, segundos);
}

/** Borra las cookies de sesión y CSRF (logout o sesión inválida). */
export function cerrarSesion(res) {
    res.clearCookie(NOMBRE_COOKIE, opcionesCookie());
    res.clearCookie(NOMBRE_COOKIE_CSRF, opcionesCsrf());
}

// ---------- Token CSRF (ADR-014, patrón "double-submit" con token firmado) ----------
//
// Formato: <aleatorio>.<firma>, donde firma = HMAC-SHA256(uuid del usuario + aleatorio).
// La firma ata el token a la sesión de ESE usuario: el token de otra cuenta no sirve,
// y nadie puede fabricar uno válido sin CSRF_SECRET.

// Igual que la sesión, pero SIN httpOnly: el JavaScript de la página debe leerla para
// copiarla en la cabecera X-CSRF-Token. Otra página no puede leerla (es de otro dominio).
const opcionesCsrf = () => ({ ...opcionesCookie(), httpOnly: false });

const firmar = (uuid, aleatorio) => createHmac("sha256", env.sesion.secretoCsrf).update(`${uuid}.${aleatorio}`).digest("base64url");

/** Crea un token CSRF nuevo para el usuario y lo pone en la cookie csrf_token. */
export function entregarCsrf(res, usuario, segundos = env.sesion.segundos) {
    const aleatorio = randomBytes(32).toString("base64url");
    const token = `${aleatorio}.${firmar(usuario.uuid, aleatorio)}`;
    res.cookie(NOMBRE_COOKIE_CSRF, token, { ...opcionesCsrf(), maxAge: segundos * 1000 });
}

/** Compara dos textos en tiempo constante: el tiempo no revela cuántos caracteres coinciden. */
function iguales(a, b) {
    const x = Buffer.from(a), y = Buffer.from(b);
    return x.length === y.length && timingSafeEqual(x, y);
}

/** ¿El token tiene el formato correcto y la firma de este usuario? */
export function csrfValido(token, usuario) {
    if (typeof token !== "string") return false;
    const [aleatorio, firma, sobra] = token.split(".");
    if (!aleatorio || !firma || sobra !== undefined) return false;
    return iguales(firma, firmar(usuario.uuid, aleatorio));
}

/**
 * Revisa la petición: la cabecera X-CSRF-Token debe existir, ser IGUAL a la cookie
 * csrf_token y tener una firma válida para el usuario de la sesión.
 * @returns {string|null} null si está bien, o el motivo (solo para log_accesos)
 */
export function revisarCsrf(req, usuario) {
    const cabecera = req.get(CABECERA_CSRF);
    const cookie = req.cookies?.[NOMBRE_COOKIE_CSRF];
    if (!cabecera) return "falta la cabecera X-CSRF-Token";
    if (!cookie) return "falta la cookie csrf_token";
    if (!iguales(cabecera, cookie)) return "la cabecera no coincide con la cookie";
    if (!csrfValido(cookie, usuario)) return "firma no válida";
    return null;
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
        if (error.name === "TokenExpiredError") {
            // jsonwebtoken revisa la firma ANTES que la fecha: un token vencido tiene
            // la firma correcta, así que leer su uuid es seguro (para log_accesos).
            const { sub } = jwt.decode(token) ?? {};
            return { error: "expirada", uuid: typeof sub === "string" ? sub : null };
        }
        return { error: "invalida" };
    }
}
