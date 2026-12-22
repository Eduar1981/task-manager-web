// sesion-pomodoro.model.js — MODELO de sesiones de pomodoro: el único archivo que toca
// la tabla `sesiones_pomodoro` (iteración 11, SDD §4.2, ADR-019).
//
// Tres ideas guían este archivo:
//
// 1. EL RELOJ ES EL DE LA BASE (RN-07). Inicio, fin y duración salen de NOW() dentro del
//    mismo SQL; Node nunca usa `new Date()` para guardar un tiempo. NOW() vale lo mismo
//    durante toda una sentencia, así que todas las asignaciones de un UPDATE ven la misma hora.
//
// 2. LA BASE GARANTIZA "UNO SOLO EN CURSO" (RN-08). No se pregunta "¿ya tiene uno?" antes
//    de insertar: entre la pregunta y el INSERT otra pestaña podría colarse (condición de
//    carrera). Se inserta directo y, si el índice único uq_sesiones_pomodoro_en_curso lo
//    rechaza (ER_DUP_ENTRY), se responde que ya hay uno.
//      PHP:  try { $st->execute(...); } catch (PDOException $e) { if ($e->errorInfo[1] == 1062) ... }
//      Node: try { await pool.execute(...); } catch (e) { if (e.code === "ER_DUP_ENTRY") ... }
//
// 3. EL MODELO NO SABE DE HTTP. Devuelve { sesion } o { error: "..." } (ver ERROR) y el
//    controlador decide si es 404 o 409. Las fechas salen como Date; el controlador
//    las convierte a ISO con -05:00 (helpers/fechas.js), como en las tareas.
//
// Los ids internos (id, usuario_id, tarea_id) salen del modelo porque el controlador y
// el modelo de tareas los necesitan; el controlador nunca los pone en la respuesta.

import { randomUUID } from "node:crypto";
import { pool } from "../config/db.js";

/** Códigos que devuelve el modelo cuando algo no se puede hacer (el controlador los traduce). */
export const ERROR = Object.freeze({
    TAREA_NO_EXISTE: "tarea_no_existe", // no existe, no es suya o está eliminada → 404
    TAREA_COMPLETADA: "tarea_completada", // → 409 «Reábrela para trabajar en ella»
    YA_HAY_UNO_EN_CURSO: "ya_hay_uno_en_curso", // → 409 con el título de la tarea en curso
    NO_EXISTE: "no_existe", // sesión que no existe o es de otro usuario → 404
    YA_TERMINADA: "ya_terminada", // → 409
});

/**
 * @typedef {{id:number, uuid:string, usuario_id:number, tarea_id:number, tarea_uuid:string,
 *   tarea_titulo:string, tarea_estado:"activo"|"inactivo", inicio:Date, fin_planeado:Date,
 *   duracion_planeada_segundos:number, fin:Date|null, duracion_segundos:number|null,
 *   resultado:"en_curso"|"completado"|"interrumpido", segundos_restantes:number|null, ahora:Date,
 *   numero_en_ciclo?:number, completados_en_ciclo?:number, descanso_minutos?:5|15}} Sesion
 */

// Columnas explícitas (nunca SELECT *) con los datos de la tarea, que la API muestra
// junto a la sesión. La tarea se une SIN filtrar su estado: una tarea eliminada conserva
// sus tiempos y sale como «Eliminada» en la exportación (RN-11).
const COLUMNAS = `s.id, s.uuid, s.usuario_id, s.tarea_id,
    t.uuid AS tarea_uuid, t.titulo AS tarea_titulo, t.estado AS tarea_estado,
    s.inicio, s.inicio + INTERVAL s.duracion_planeada_segundos SECOND AS fin_planeado,
    s.duracion_planeada_segundos, s.fin, s.duracion_segundos, s.resultado,
    IF(s.resultado = 'en_curso',
       GREATEST(0, TIMESTAMPDIFF(SECOND, NOW(), s.inicio + INTERVAL s.duracion_planeada_segundos SECOND)),
       NULL) AS segundos_restantes,
    NOW() AS ahora`;
const DESDE = "FROM sesiones_pomodoro s JOIN tareas t ON t.id = s.tarea_id";

// La fórmula para TERMINAR (RF-44), y también para CERRAR UN VENCIDO (RN-09): con un
// pomodoro que ya pasó de 25 min, LEAST deja fin = inicio + 25 min, duración = 1500 y
// resultado = completado, justo lo que pide RN-09. Una sola fórmula, un solo lugar donde equivocarse.
// OJO: MySQL aplica el SET de izquierda a derecha y cada asignación ve los valores nuevos.
// Por eso ninguna usa una columna que otra cambia: todas parten de `inicio` y de NOW().
const SET_TERMINAR = `fin = LEAST(NOW(), inicio + INTERVAL duracion_planeada_segundos SECOND),
    duracion_segundos = LEAST(TIMESTAMPDIFF(SECOND, inicio, NOW()), duracion_planeada_segundos),
    resultado = IF(TIMESTAMPDIFF(SECOND, inicio, NOW()) >= duracion_planeada_segundos, 'completado', 'interrumpido')`;

// ---------- Lecturas internas ----------

async function buscarPorId(id, conexion = pool) {
    const [filas] = await conexion.execute(`SELECT ${COLUMNAS} ${DESDE} WHERE s.id = ?`, [id]);
    return filas[0] ?? null;
}

async function buscarEnCurso(usuarioId, conexion = pool) {
    const [filas] = await conexion.execute(
        `SELECT ${COLUMNAS} ${DESDE} WHERE s.usuario_id = ? AND s.resultado = 'en_curso' AND s.estado = 'activo'`,
        [usuarioId],
    );
    return filas[0] ?? null;
}

/**
 * Agrega la posición en el ciclo de 4 (RN-12). n = pomodoros COMPLETADOS del usuario el
 * mismo día (de Colombia) en que empezó esta sesión, contando hasta ella (por inicio, y por
 * id si empezaron en el mismo segundo). Se cuenta el día del inicio, no el de hoy: uno que
 * empieza a las 11:50 p. m. cuenta para el día en que empezó. Nada extra se guarda.
 * @returns {Promise<Sesion|null>}
 */
async function conCiclo(sesion, conexion = pool) {
    if (!sesion) return null;
    const [[{ n }]] = await conexion.execute(
        `SELECT COUNT(o.id) AS n
         FROM sesiones_pomodoro s
         JOIN sesiones_pomodoro o
           ON o.usuario_id = s.usuario_id AND o.resultado = 'completado' AND o.estado = 'activo'
          AND o.inicio >= DATE(s.inicio) AND o.inicio < DATE(s.inicio) + INTERVAL 1 DAY
          AND (o.inicio < s.inicio OR (o.inicio = s.inicio AND o.id <= s.id))
         WHERE s.id = ?`,
        [sesion.id],
    );
    const completados = Number(n);
    if (sesion.resultado !== "completado") {
        // En curso o interrumpido: es el siguiente después de los completados.
        return { ...sesion, numero_en_ciclo: (completados % 4) + 1 };
    }
    // Completado: ya se cuenta a sí mismo. El 4.º, 8.º… da descanso largo.
    const enCiclo = ((completados - 1) % 4) + 1;
    return { ...sesion, numero_en_ciclo: enCiclo, completados_en_ciclo: enCiclo, descanso_minutos: completados % 4 === 0 ? 15 : 5 };
}

/**
 * Cierra con SET_TERMINAR la sesión `id` si sigue en curso y cumple `condicionExtra`.
 * Devuelve la sesión cerrada, o null si otra petición la cerró primero (affectedRows = 0).
 */
async function cerrarSiSigueEnCurso(id, condicionExtra, conexion) {
    const [resultado] = await conexion.execute(
        `UPDATE sesiones_pomodoro SET ${SET_TERMINAR}
         WHERE id = ? AND resultado = 'en_curso' ${condicionExtra}`,
        [id],
    );
    return resultado.affectedRows === 1 ? conCiclo(await buscarPorId(id, conexion), conexion) : null;
}

// ---------- Operaciones ----------

/**
 * RN-09: cierra el pomodoro VENCIDO del usuario (más de 25 min en curso) como completado,
 * con 1500 s y fin = inicio + 25 min. Se llama al empezar cada operación de pomodoros.
 * Primero se busca cuál es (para poder decir cuál se cerró, meta.cerrado) y luego se cierra
 * por id repitiendo las condiciones: si dos peticiones llegan a la vez, solo una lo cierra.
 * @returns {Promise<Sesion|null>} la sesión que se cerró ahora, o null
 */
export async function cerrarVencidos(usuarioId, conexion = pool) {
    const [filas] = await conexion.execute(
        `SELECT id FROM sesiones_pomodoro
         WHERE usuario_id = ? AND resultado = 'en_curso' AND estado = 'activo'
           AND inicio + INTERVAL duracion_planeada_segundos SECOND <= NOW()`,
        [usuarioId],
    );
    if (filas.length === 0) return null;
    return cerrarSiSigueEnCurso(filas[0].id, "AND inicio + INTERVAL duracion_planeada_segundos SECOND <= NOW()", conexion);
}

/**
 * RF-42, RF-43: el pomodoro en curso del usuario, después de cerrar el vencido.
 * @returns {Promise<{activo: Sesion|null, cerrado: Sesion|null}>}
 */
export async function activo(usuarioId) {
    const cerrado = await cerrarVencidos(usuarioId);
    return { activo: await conCiclo(await buscarEnCurso(usuarioId)), cerrado };
}

/**
 * RF-40, RF-41: inicia un pomodoro en una tarea activa, pendiente y del usuario.
 * INSERT … SELECT: la fila solo se crea si la tarea cumple las condiciones, en UNA
 * sentencia (sin "preguntar y luego insertar"). El cliente no envía ningún tiempo.
 * @returns {Promise<{sesion: Sesion} | {error: string, enCurso?: Sesion|null}>}
 */
export async function iniciar(usuarioId, tareaUuid) {
    await cerrarVencidos(usuarioId);
    const uuid = randomUUID();
    let insertadas;
    try {
        const [resultado] = await pool.execute(
            `INSERT INTO sesiones_pomodoro (uuid, usuario_id, tarea_id)
             SELECT ?, usuario_id, id FROM tareas
             WHERE uuid = ? AND usuario_id = ? AND estado = 'activo' AND completada = 0`,
            [uuid, tareaUuid, usuarioId],
        );
        insertadas = resultado.affectedRows;
    } catch (error) {
        // Solo el índice de "uno en curso"; cualquier otro error sigue a manejarErrores.
        if (error.code === "ER_DUP_ENTRY" && error.sqlMessage?.includes("uq_sesiones_pomodoro_en_curso")) {
            return { error: ERROR.YA_HAY_UNO_EN_CURSO, enCurso: await buscarEnCurso(usuarioId) };
        }
        throw error;
    }

    if (insertadas === 0) {
        // No se insertó: ¿la tarea no existe (o no es suya) o está completada?
        const [filas] = await pool.execute(
            "SELECT completada FROM tareas WHERE uuid = ? AND usuario_id = ? AND estado = 'activo'",
            [tareaUuid, usuarioId],
        );
        return { error: filas.length === 0 ? ERROR.TAREA_NO_EXISTE : ERROR.TAREA_COMPLETADA };
    }

    const [filas] = await pool.execute("SELECT id FROM sesiones_pomodoro WHERE uuid = ?", [uuid]);
    return { sesion: await conCiclo(await buscarPorId(filas[0].id)) };
}

/**
 * RF-44: termina el pomodoro del usuario. Queda interrumpido antes de 25 min y completado
 * desde los 25 (nunca más de 1500 s). NO llama antes a cerrarVencidos: SET_TERMINAR ya
 * cierra un vencido igual que RN-09, y así terminar justo al llegar a 0 no responde
 * «ya terminado» por haberlo cerrado un instante antes.
 * @returns {Promise<{sesion: Sesion} | {error: string}>}
 */
export async function terminar(usuarioId, uuid) {
    const [filas] = await pool.execute(
        "SELECT id, resultado FROM sesiones_pomodoro WHERE uuid = ? AND usuario_id = ? AND estado = 'activo'",
        [uuid, usuarioId],
    );
    if (filas.length === 0) return { error: ERROR.NO_EXISTE };
    const cerrada = await cerrarSiSigueEnCurso(filas[0].id, "", pool);
    return cerrada ? { sesion: cerrada } : { error: ERROR.YA_TERMINADA };
}

/**
 * RN-11: al eliminar o completar una tarea, termina su pomodoro en curso. Recibe la
 * CONEXIÓN de la transacción del modelo de tareas, para que la tarea y la sesión cambien
 * juntas o ninguna. FOR UPDATE bloquea la fila hasta el COMMIT.
 * @param {import("mysql2/promise").PoolConnection} conexion
 * @returns {Promise<Sesion|null>} la sesión terminada (para meta.pomodoro_terminado), o null
 */
export async function terminarEnCursoDeTarea(conexion, tareaId, usuarioId) {
    const [filas] = await conexion.execute(
        `SELECT id FROM sesiones_pomodoro
         WHERE tarea_id = ? AND usuario_id = ? AND resultado = 'en_curso' AND estado = 'activo' FOR UPDATE`,
        [tareaId, usuarioId],
    );
    return filas.length === 0 ? null : cerrarSiSigueEnCurso(filas[0].id, "", conexion);
}

/**
 * RF-13: tiempo invertido en una tarea (solo sesiones terminadas; la en curso no suma).
 * Antes cierra el vencido del usuario, para que un pomodoro abandonado ya cuente (RN-09).
 * @returns {Promise<{tiempo_invertido_segundos:number, pomodoros_completados:number, pomodoros_interrumpidos:number}>}
 */
export async function tiempoInvertido(tareaId, usuarioId) {
    await cerrarVencidos(usuarioId);
    // SUM de enteros llega como texto (DECIMAL en mysql2): por eso Number().
    const [[fila]] = await pool.execute(
        `SELECT COALESCE(SUM(duracion_segundos), 0) AS segundos,
                COALESCE(SUM(resultado = 'completado'), 0) AS completados,
                COALESCE(SUM(resultado = 'interrumpido'), 0) AS interrumpidos
         FROM sesiones_pomodoro
         WHERE tarea_id = ? AND usuario_id = ? AND resultado <> 'en_curso' AND estado = 'activo'`,
        [tareaId, usuarioId],
    );
    return {
        tiempo_invertido_segundos: Number(fila.segundos),
        pomodoros_completados: Number(fila.completados),
        pomodoros_interrumpidos: Number(fila.interrumpidos),
    };
}

// ---------- Resumen y exportación (RF-46, RF-47) ----------

// `desde` y `hasta` son días de Colombia ya validados ("AAAA-MM-DD", ambos incluidos).
// Se compara el DATETIME local `inicio` con el rango, sin DATE(inicio) (así se usa el índice)
// y sin CONVERT_TZ: los DATETIME ya están en hora de Colombia (SDD §4.5).
const WHERE_RANGO = `s.usuario_id = ? AND s.resultado <> 'en_curso' AND s.estado = 'activo'
    AND s.inicio >= ? AND s.inicio < DATE_ADD(?, INTERVAL 1 DAY)`;
const ORDEN_RANGO = "s.inicio, s.id";

/**
 * RF-47: sesiones terminadas del rango, paginadas, con el total y la suma de segundos.
 * @returns {Promise<{sesiones: Sesion[], total: number, total_segundos: number}>}
 */
export async function listar(usuarioId, { desde, hasta, pagina, porPagina }) {
    await cerrarVencidos(usuarioId);
    const valores = [usuarioId, desde, hasta];
    const [[resumen]] = await pool.execute(
        `SELECT COUNT(*) AS total, COALESCE(SUM(s.duracion_segundos), 0) AS total_segundos
         FROM sesiones_pomodoro s WHERE ${WHERE_RANGO}`,
        valores,
    );
    // LIMIT y OFFSET como texto, igual que en tarea.model.js.
    const [sesiones] = await pool.execute(
        `SELECT ${COLUMNAS} ${DESDE} WHERE ${WHERE_RANGO} ORDER BY ${ORDEN_RANGO} LIMIT ? OFFSET ?`,
        [...valores, String(porPagina), String((pagina - 1) * porPagina)],
    );
    return { sesiones, total: Number(resumen.total), total_segundos: Number(resumen.total_segundos) };
}

/**
 * RF-46: todas las sesiones terminadas del rango, para el CSV o el JSON (máx. 366 días,
 * lo limita el validador). Incluye las de tareas eliminadas (tarea_estado = 'inactivo').
 * @returns {Promise<Sesion[]>}
 */
export async function paraExportar(usuarioId, { desde, hasta }) {
    await cerrarVencidos(usuarioId);
    const [sesiones] = await pool.execute(
        `SELECT ${COLUMNAS} ${DESDE} WHERE ${WHERE_RANGO} ORDER BY ${ORDEN_RANGO}`,
        [usuarioId, desde, hasta],
    );
    return sesiones;
}
