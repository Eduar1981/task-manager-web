// usuario.model.js — MODELO de usuarios: el único archivo que toca la tabla `usuarios` (etapa 7).
//
// Igual que tarea.model.js: consultas preparadas, columnas explícitas y solo
// cuentas activas. El password_hash SOLO sale de aquí en buscarParaLogin;
// el resto de funciones nunca lo devuelven, para que no termine por error en una respuesta.

import { randomUUID } from "node:crypto";
import { pool } from "../config/db.js";
import * as Tarea from "./tarea.model.js";
import * as Sesiones from "./sesion-pomodoro.model.js";

/**
 * @typedef {{id:number, uuid:string, nombre:string, correo:string, es_demo:0|1, vence_en:Date|null,
 *   demo_vencida:0|1}} Usuario
 */

// es_demo y vence_en (iteración 9): una cuenta temporal de demo. demo_vencida lo calcula la base
// con su propio reloj (hora de Colombia), igual que vence_en: así no hay dos relojes que comparar.
const COLUMNAS_PUBLICAS = "id, uuid, nombre, correo, es_demo, vence_en, (es_demo = 1 AND vence_en <= NOW()) AS demo_vencida";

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
        // es_demo = 0 de forma explícita: solo crearDemo escribe es_demo = 1 (barrera de ADR-022).
        "INSERT INTO usuarios (uuid, nombre, correo, password_hash, es_demo, estado) VALUES (?, ?, ?, ?, 0, 'activo')",
        [uuid, nombre, correo, passwordHash],
    );
    return buscarPorUuid(uuid);
}

/**
 * Para el login: la cuenta activa con su hash, o null. Las cuentas demo NUNCA entran con
 * contraseña (iteración 9): su hash es de un secreto que nadie guardó, y además se excluyen aquí.
 * @returns {Promise<(Usuario & {password_hash:string})|null>}
 */
export async function buscarParaLogin(correo) {
    const [filas] = await pool.execute(
        `SELECT ${COLUMNAS_PUBLICAS}, password_hash FROM usuarios WHERE correo = ? AND estado = 'activo' AND es_demo = 0`,
        [correo],
    );
    return filas[0] ?? null;
}

/**
 * Para cada petición con sesión: la cuenta activa con ese uuid, o null.
 * Si la cuenta se desactiva, su sesión deja de servir en la siguiente petición.
 * Una demo vencida SÍ se devuelve, con demo_vencida = 1: autenticar.js la rechaza con su propio
 * mensaje («La demo terminó»), aunque la limpieza todavía no la haya borrado.
 * @returns {Promise<Usuario|null>}
 */
export async function buscarPorUuid(uuid) {
    const [filas] = await pool.execute(
        `SELECT ${COLUMNAS_PUBLICAS} FROM usuarios WHERE uuid = ? AND estado = 'activo'`,
        [uuid],
    );
    return filas[0] ?? null;
}

// ---------- Cuentas demo (iteración 9, aprobado por Eduar el 2026-12-28) ----------

/**
 * Crea una cuenta demo con sus datos de ejemplo, TODO EN UNA TRANSACCIÓN: si falla una tarea o
 * un pomodoro, no queda una cuenta a medias. La única función que escribe es_demo = 1.
 * vence_en lo calcula la base (NOW() + segundos), en hora de Colombia.
 * Orden de bloqueo: solo inserta filas nuevas, que nadie más conoce todavía: no espera a nadie.
 * @param {{nombre:string, correo:string, passwordHash:string, segundos:number,
 *   tareas: import("../config/demo.js").TareaDeEjemplo[]}} datos
 * @returns {Promise<Usuario>}
 */
export async function crearDemo({ nombre, correo, passwordHash, segundos, tareas }) {
    const uuid = randomUUID();
    const conexion = await pool.getConnection();
    try {
        await conexion.beginTransaction();
        const [resultado] = await conexion.execute(
            `INSERT INTO usuarios (uuid, nombre, correo, password_hash, es_demo, vence_en, estado)
             VALUES (?, ?, ?, ?, 1, NOW() + INTERVAL ? SECOND, 'activo')`,
            [uuid, nombre, correo, passwordHash, segundos],
        );
        const usuarioId = resultado.insertId;
        for (const tarea of tareas) {
            const tareaId = await Tarea.crearDeEjemplo(conexion, usuarioId, tarea);
            for (const pomodoro of tarea.pomodoros ?? []) {
                await Sesiones.crearDeEjemplo(conexion, usuarioId, tareaId, pomodoro);
            }
        }
        await conexion.commit();
    } catch (error) {
        await conexion.rollback();
        throw error;
    } finally {
        conexion.release();
    }
    return buscarPorUuid(uuid);
}

/**
 * Demos vigentes ahora (para DEMO_MAXIMO_ACTIVAS). Usa el índice idx_usuarios_demo.
 * @returns {Promise<number>}
 */
export async function contarDemosVigentes() {
    const [[{ n }]] = await pool.execute("SELECT COUNT(*) AS n FROM usuarios WHERE es_demo = 1 AND vence_en > NOW()");
    return Number(n);
}
