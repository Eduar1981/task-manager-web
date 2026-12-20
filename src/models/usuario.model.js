// usuario.model.js — MODELO de usuarios: el único archivo que toca la tabla `usuarios` (etapa 7).
//
// Igual que tarea.model.js: consultas preparadas, columnas explícitas y solo
// cuentas activas. El password_hash SOLO sale de aquí en buscarParaLogin;
// el resto de funciones nunca lo devuelven, para que no termine por error en una respuesta.

import { randomUUID } from "node:crypto";
import { pool } from "../config/db.js";

/** @typedef {{id:number, uuid:string, nombre:string, correo:string}} Usuario */

const COLUMNAS_PUBLICAS = "id, uuid, nombre, correo";

/**
 * ¿Ya hay una cuenta con este correo? Incluye las inactivas: un correo solo
 * puede tener una cuenta (RN-02), aunque esté desactivada.
 * @returns {Promise<boolean>}
 */
export async function existeCorreo(correo) {
    const [filas] = await pool.execute("SELECT 1 FROM usuarios WHERE correo = ? LIMIT 1", [correo]);
    return filas.length > 0;
}

/**
 * Crea la cuenta con la contraseña YA convertida en hash (lo hace el controlador).
 * Si dos registros con el mismo correo llegan a la vez, el índice UNIQUE de
 * `correo` rechaza el segundo con ER_DUP_ENTRY.
 * @returns {Promise<Usuario>}
 */
export async function crear({ nombre, correo, passwordHash }) {
    const uuid = randomUUID();
    await pool.execute(
        "INSERT INTO usuarios (uuid, nombre, correo, password_hash, estado) VALUES (?, ?, ?, ?, 'activo')",
        [uuid, nombre, correo, passwordHash],
    );
    return buscarPorUuid(uuid);
}

/**
 * Para el login: la cuenta activa con su hash, o null.
 * @returns {Promise<(Usuario & {password_hash:string})|null>}
 */
export async function buscarParaLogin(correo) {
    const [filas] = await pool.execute(
        `SELECT ${COLUMNAS_PUBLICAS}, password_hash FROM usuarios WHERE correo = ? AND estado = 'activo'`,
        [correo],
    );
    return filas[0] ?? null;
}

/**
 * Para cada petición con sesión: la cuenta activa con ese uuid, o null.
 * Si la cuenta se desactiva, su sesión deja de servir en la siguiente petición.
 * @returns {Promise<Usuario|null>}
 */
export async function buscarPorUuid(uuid) {
    const [filas] = await pool.execute(
        `SELECT ${COLUMNAS_PUBLICAS} FROM usuarios WHERE uuid = ? AND estado = 'activo'`,
        [uuid],
    );
    return filas[0] ?? null;
}
