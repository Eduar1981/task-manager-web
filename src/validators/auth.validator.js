// auth.validator.js — Reglas de entrada de las cuentas (RF-01 a RF-05, RN-02, etapa 7).
// Mismo principio que las tareas: validar y rechazar, no "limpiar" a escondidas.
// Los límites coinciden con la tabla usuarios (SDD §4.2) y serán los del formulario.

import { esObjeto, estaDanado, hayErrores, TEXTO_DANADO } from "./comunes.js";
import { DOMINIO_DEMO } from "../config/demo.js";

export const LIMITES_CUENTA = {
    nombre: { min: 2, max: 100 },
    correo: { max: 150 },
    password: { min: 8, max: 72 },
};

// Letras de cualquier idioma (\p{L}: incluye tildes y ñ) separadas por un espacio.
const PATRON_NOMBRE = /^\p{L}+( \p{L}+)*$/u;
// Formato básico: algo@algo.dominio, sin espacios. La prueba real de que el correo
// existe sería enviar un mensaje, que está fuera del alcance de la versión 1.
const PATRON_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** RN-02: el correo se guarda en minúsculas y sin espacios en los extremos. */
const normalizarCorreo = (correo) => correo.trim().toLowerCase();

function revisarNombre(valor) {
    if (typeof valor !== "string" || valor.trim() === "") return "El nombre es obligatorio.";
    if (estaDanado(valor)) return TEXTO_DANADO;
    const limpio = valor.trim().replace(/\s+/g, " ");
    const { min, max } = LIMITES_CUENTA.nombre;
    if (limpio.length < min || limpio.length > max) return `El nombre debe tener entre ${min} y ${max} caracteres.`;
    if (!PATRON_NOMBRE.test(limpio)) return "El nombre solo puede tener letras y espacios, ej. Ana María.";
}

function revisarCorreo(valor) {
    if (typeof valor !== "string" || valor.trim() === "") return "El correo es obligatorio.";
    const correo = normalizarCorreo(valor);
    if (correo.length > LIMITES_CUENTA.correo.max) return `El correo admite máximo ${LIMITES_CUENTA.correo.max} caracteres.`;
    if (!PATRON_CORREO.test(correo)) return "Escribe un correo válido, ej. ana@correo.com.";
    // Iteración 9: el dominio de las cuentas demo es solo para ellas (barrera de ADR-022).
    if (correo.endsWith(`@${DOMINIO_DEMO}`)) return "Ese correo está reservado para la demo. Usa tu propio correo.";
}

/**
 * RF-03: de 8 a 72 caracteres. bcrypt solo usa los primeros 72 BYTES: una "ñ" o
 * una tilde ocupan 2, así que también se cuentan los bytes. La contraseña nunca
 * se recorta ni se modifica: lo que se escribe es lo que se guarda (con hash).
 */
function revisarPassword(valor) {
    if (typeof valor !== "string" || valor === "") return "La contraseña es obligatoria.";
    if (estaDanado(valor)) return TEXTO_DANADO;
    const { min, max } = LIMITES_CUENTA.password;
    if (valor.length < min) return `La contraseña debe tener mínimo ${min} caracteres (tiene ${valor.length}).`;
    if (Buffer.byteLength(valor, "utf8") > max) return `La contraseña admite máximo ${max} caracteres (las letras con tilde o ñ cuentan doble).`;
}

/** POST /auth/registro — { nombre, correo, password } */
export function validarRegistro(cuerpo) {
    if (!esObjeto(cuerpo)) return { errores: { cuerpo: "Envía los datos de la cuenta como un objeto JSON." } };

    const errores = {};
    const mensaje = (campo, texto) => { if (texto) errores[campo] = texto; };
    mensaje("nombre", revisarNombre(cuerpo.nombre));
    mensaje("correo", revisarCorreo(cuerpo.correo));
    mensaje("password", revisarPassword(cuerpo.password));
    if (hayErrores(errores)) return { errores };

    return {
        datos: {
            nombre: cuerpo.nombre.trim().replace(/\s+/g, " "),
            correo: normalizarCorreo(cuerpo.correo),
            password: cuerpo.password,
        },
        errores: null,
    };
}

/**
 * POST /auth/login — { correo, password }
 * Solo se revisa que vengan los dos campos. No se aplican las reglas del registro
 * a la contraseña: decir "debe tener 8 caracteres" en el login daría pistas a un
 * atacante. Una contraseña incorrecta es simplemente incorrecta (RF-05).
 */
export function validarLogin(cuerpo) {
    if (!esObjeto(cuerpo)) return { errores: { cuerpo: "Envía el correo y la contraseña como un objeto JSON." } };

    const errores = {};
    if (typeof cuerpo.correo !== "string" || cuerpo.correo.trim() === "") errores.correo = "Escribe tu correo.";
    if (typeof cuerpo.password !== "string" || cuerpo.password === "") errores.password = "Escribe tu contraseña.";
    if (hayErrores(errores)) return { errores };

    // Más de 72 bytes nunca puede ser una contraseña registrada: se rechaza sin
    // gastar bcrypt (y sin ofrecer a un atacante una forma de cargar el servidor).
    return {
        datos: {
            correo: normalizarCorreo(cuerpo.correo),
            password: cuerpo.password,
            imposible: Buffer.byteLength(cuerpo.password, "utf8") > LIMITES_CUENTA.password.max
                || cuerpo.correo.length > LIMITES_CUENTA.correo.max,
        },
        errores: null,
    };
}
