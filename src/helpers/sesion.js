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

// ---------- Duración: se renueva con el uso, con un tope (ADR-024) ----------
//
// La sesión vence tras JWT_EXPIRES_IN (2 h) SIN uso y, aunque se use sin parar, a más tardar
// SESION_MAXIMA (12 h) después del inicio de sesión. Para saber cuándo fue ese inicio, el JWT
// lleva `ini` (segundos desde 1970), firmado como todo el token: nadie puede correrlo.
// No hace falta guardar nada en la base: cada token renovado copia el mismo `ini`.
//
// PHP: es como session.gc_maxlifetime (que cuenta desde el último uso) más una revisión propia
// de la hora del login guardada en $_SESSION.

/** Segundos desde 1970, como los usa el JWT (iat, exp). Lee Date.now(): las pruebas lo simulan. */
const ahoraSegundos = () => Math.floor(Date.now() / 1000);

/** Se renueva como mucho una vez por minuto: no se firma un token nuevo en cada petición. */
export const RENOVAR_TRAS_SEGUNDOS = 60;

/** Vencimiento: JWT_EXPIRES_IN desde ahora, sin pasar de SESION_MAXIMA desde el inicio. */
export function calcularVencimiento(inicio, ahora = ahoraSegundos()) {
    return Math.min(ahora + env.sesion.segundos, inicio + env.sesion.maximaSegundos);
}

/** Firma el token con un vencimiento exacto y lo guarda en la cookie, que vence con él. */
function guardarToken(res, datos, vence, ahora) {
    const token = jwt.sign({ ...datos, exp: vence }, env.sesion.secreto, { algorithm: ALGORITMO });
    res.cookie(NOMBRE_COOKIE, token, { ...opcionesCookie(), maxAge: (vence - ahora) * 1000 });
}

/**
 * Inicia la sesión: firma el JWT y lo guarda en la cookie. Cookie y token vencen juntos (SDD §7).
 * La demo (iteración 9) pasa su propia duración, DEMO_DURACION: vence con la cuenta y nunca
 * se renueva, así que su token no lleva `ini`.
 * @returns {number} cuándo vence (segundos desde 1970)
 */
export function iniciarSesion(res, usuario, segundosDemo = null) {
    const ahora = ahoraSegundos();
    const vence = segundosDemo ? ahora + segundosDemo : calcularVencimiento(ahora, ahora);
    guardarToken(res, segundosDemo ? { sub: usuario.uuid } : { sub: usuario.uuid, ini: ahora }, vence, ahora);
    entregarCsrf(res, usuario, vence - ahora);
    return vence;
}

/**
 * Renueva la sesión de una petición que ya pasó por autenticar (ADR-024). No hace nada si:
 * es una demo (vence con su cuenta), se renovó hace menos de un minuto, o ya llegó al tope.
 * La cookie CSRF se vuelve a poner con el MISMO valor y la nueva duración: las otras pestañas
 * lo siguen usando. Si falta o no es de este usuario, se entrega uno nuevo.
 * @param {{ uuid: string, ini: number, iat: number, exp: number }} sesion  lo que dio leerSesion
 * @returns {{ vence: number, csrfEntregado: boolean }}
 */
export function renovarSesion(req, res, usuario, sesion) {
    const sinCambio = { vence: sesion.exp, csrfEntregado: false };
    if (usuario.es_demo === 1) return sinCambio;
    const ahora = ahoraSegundos();
    if (ahora - sesion.iat < RENOVAR_TRAS_SEGUNDOS) return sinCambio;
    const vence = calcularVencimiento(sesion.ini, ahora);
    if (vence <= sesion.exp) return sinCambio; // ya está en el tope de SESION_MAXIMA

    guardarToken(res, { sub: usuario.uuid, ini: sesion.ini }, vence, ahora);
    const csrf = req.cookies?.[NOMBRE_COOKIE_CSRF];
    if (csrfValido(csrf, usuario)) {
        res.cookie(NOMBRE_COOKIE_CSRF, csrf, { ...opcionesCsrf(), maxAge: (vence - ahora) * 1000 });
    } else {
        entregarCsrf(res, usuario, vence - ahora);
    }
    return { vence, csrfEntregado: true };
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
 * `ini`: hora del inicio de sesión (ADR-024). Un token de antes de ADR-024 no la trae: se usa
 * `iat`, la hora en que se firmó, que para esos tokens es la del inicio de sesión.
 * `tope` (solo con "expirada"): venció por SESION_MAXIMA, no por falta de uso.
 * @returns {{uuid:string, ini:number, iat:number, exp:number}|{error:"sin_sesion"|"expirada"|"invalida", tope?:boolean}}
 */
export function leerSesion(req) {
    const token = req.cookies?.[NOMBRE_COOKIE];
    if (!token) return { error: "sin_sesion" };
    try {
        const { sub, ini, iat, exp } = jwt.verify(token, env.sesion.secreto, { algorithms: [ALGORITMO] });
        if (typeof sub !== "string" || !Number.isInteger(iat) || !Number.isInteger(exp)) return { error: "invalida" };
        return { uuid: sub, ini: Number.isInteger(ini) ? ini : iat, iat, exp };
    } catch (error) {
        if (error.name === "TokenExpiredError") {
            // jsonwebtoken revisa la firma ANTES que la fecha: un token vencido tiene
            // la firma correcta, así que leer su uuid es seguro (para log_accesos).
            const { sub, ini, iat, exp } = jwt.decode(token) ?? {};
            const inicio = Number.isInteger(ini) ? ini : iat;
            const tope = Number.isInteger(ini) && Number.isInteger(exp) && exp >= inicio + env.sesion.maximaSegundos;
            return { error: "expirada", uuid: typeof sub === "string" ? sub : null, tope };
        }
        return { error: "invalida" };
    }
}
