// log-acceso.model.js — Registro de accesos (RNF-19, ADR-012, etapa 7).
//
// Guarda quién entró, quién falló y desde dónde, para detectar ataques de fuerza
// bruta. NUNCA guarda la contraseña escrita, ni el token, ni el cuerpo de la petición.
// Retención: 12 meses (la limpieza automática se programa en la etapa 9).
//
// Comparación con PHP: es el INSERT INTO log_accesos que se pondría en login.php
// después de password_verify(), con $_SERVER['REMOTE_ADDR'] y $_SERVER['HTTP_USER_AGENT'].

import { pool } from "../config/db.js";
import { registrarError } from "../helpers/registrar-error.js";

/** Eventos permitidos (ADR-012): una lista cerrada, como un ENUM. */
export const EVENTOS = Object.freeze({
    loginExitoso: "login_exitoso",
    loginFallido: "login_fallido",
    logout: "logout",
    sesionExpirada: "sesion_expirada",
    cuentaBloqueada: "cuenta_bloqueada",
    accesoDenegado: "acceso_denegado",
    demoCreada: "demo_creada", // iteración 9: también sirve para contar las demos por IP
});
const VALIDOS = new Set(Object.values(EVENTOS));

const recortar = (texto, max) => (typeof texto === "string" && texto !== "" ? texto.slice(0, max) : null);

/**
 * Registra un evento. No lanza errores: si la tabla falla, el usuario igual
 * puede iniciar sesión, y el problema queda en storage/logs/ para revisarlo.
 * @param {import("express").Request} req
 * @param {{evento:string, usuarioId?:number|null, usuarioIntentado?:string|null, detalle?:string|null}} datos
 */
export async function registrar(req, { evento, usuarioId = null, usuarioIntentado = null, detalle = null }) {
    if (!VALIDOS.has(evento)) throw new Error(`Evento de acceso desconocido: ${evento}`);
    try {
        await pool.execute(
            `INSERT INTO log_accesos (usuario_id, usuario_intentado, evento, detalle, ip, navegador)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
                usuarioId,
                recortar(usuarioIntentado, 150),
                evento,
                recortar(detalle, 255),
                // req.ip es la IP real del visitante; en producción, detrás del proxy de
                // Hostinger, lo es gracias a app.set("trust proxy", 1) (SDD §6).
                recortar(req.ip, 45),
                recortar(req.get("user-agent"), 255),
            ],
        );
    } catch (error) {
        registrarError(error, req);
    }
}

/**
 * Cuántas veces ocurrió un evento desde la IP de esta petición en los últimos `segundos`, y cuántos
 * segundos faltan para que salga de la ventana el más viejo (POST /auth/demo, iteración 9).
 * La hora es la de la base (NOW()), la misma con la que se guardó fecha_hora.
 * @returns {Promise<{total:number, segundosRestantes:number}>}
 */
export async function contarRecientes(req, evento, segundos) {
    const [[fila]] = await pool.execute(
        `SELECT COUNT(*) AS total,
                GREATEST(0, TIMESTAMPDIFF(SECOND, NOW(), MIN(fecha_hora) + INTERVAL ? SECOND)) AS restantes
         FROM log_accesos
         WHERE evento = ? AND ip = ? AND fecha_hora > NOW() - INTERVAL ? SECOND`,
        [segundos, evento, recortar(req.ip, 45), segundos],
    );
    return { total: Number(fila.total), segundosRestantes: Number(fila.restantes ?? 0) };
}
