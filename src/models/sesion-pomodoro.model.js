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
//
// 4. CADA SESIÓN GUARDA SU COPIA (SDD 1.20, ADR-021, RN-13). Al iniciar se copian a la sesión
//    las duraciones y el ciclo que aplican (tarea > general del usuario > fábrica). Cerrar,
//    terminar, el ciclo y el descanso leen SIEMPRE esa copia, nunca la configuración actual:
//    cambiar los valores después no toca el pomodoro en curso ni las sesiones guardadas.

import { randomUUID } from "node:crypto";
import { pool } from "../config/db.js";
import { CAMPOS, FABRICA } from "../config/pomodoro.js";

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
 *   tarea_titulo:string, tarea_estado:"activo"|"inactivo", tarea_completada:0|1, inicio:Date, fin_planeado:Date,
 *   duracion_planeada_segundos:number, fin:Date|null, duracion_segundos:number|null,
 *   descanso_planeado_segundos:number, descanso_largo_planeado_segundos:number, pomodoros_por_ciclo:number,
 *   resultado:"en_curso"|"completado"|"interrumpido", segundos_restantes:number|null, ahora:Date,
 *   numero_en_ciclo?:number, completados_en_ciclo?:number, descanso_largo?:boolean, descanso_minutos?:number}} Sesion
 */

// Columnas explícitas (nunca SELECT *) con los datos de la tarea, que la API muestra
// junto a la sesión. La tarea se une SIN filtrar su estado: una tarea eliminada conserva
// sus tiempos y sale como «Eliminada» en la exportación (RN-11); tarea_completada da
// «Completada» o «Pendiente» en la columna «Estado de la tarea».
const COLUMNAS = `s.id, s.uuid, s.usuario_id, s.tarea_id,
    t.uuid AS tarea_uuid, t.titulo AS tarea_titulo, t.estado AS tarea_estado, t.completada AS tarea_completada,
    s.inicio, s.inicio + INTERVAL s.duracion_planeada_segundos SECOND AS fin_planeado,
    s.duracion_planeada_segundos, s.descanso_planeado_segundos, s.descanso_largo_planeado_segundos,
    s.pomodoros_por_ciclo, s.fin, s.duracion_segundos, s.resultado,
    IF(s.resultado = 'en_curso',
       GREATEST(0, TIMESTAMPDIFF(SECOND, NOW(), s.inicio + INTERVAL s.duracion_planeada_segundos SECOND)),
       NULL) AS segundos_restantes,
    NOW() AS ahora`;
const DESDE = "FROM sesiones_pomodoro s JOIN tareas t ON t.id = s.tarea_id";

// La fórmula para TERMINAR (RF-44), y también para CERRAR UN VENCIDO (RN-09): con un
// pomodoro que ya pasó su duración planeada (la de SU copia: 25 min, 50 min…), LEAST deja
// fin = inicio + planeada, duración = planeada y resultado = completado, justo lo que pide RN-09. Una sola fórmula, un solo lugar donde equivocarse.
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
 * Posición en el ciclo del descanso largo (RN-12, PA-15 opción A, ADR-021 §8). Función pura,
 * sin base de datos, para poder probar el ejemplo del ADR con números.
 *
 * El contador es del usuario y del día, pero cada completado usa el ciclo de SU sesión:
 * suma 1 y, si el contador llega a ese ciclo (o lo pasa), ese pomodoro da descanso largo
 * y el contador vuelve a 0. Con todas las sesiones en 4 da lo mismo que el antiguo «% 4».
 *
 * @param {{pomodoros_por_ciclo:number}[]} completados completados del día hasta la sesión, en
 *   orden (inicio, id). Si la sesión está completada, ella es el último.
 * @param {Sesion} sesion
 */
export function posicionEnCiclo(completados, sesion) {
    let contador = 0;
    let ultimo = null;
    for (const { pomodoros_por_ciclo: ciclo } of completados) {
        contador += 1;
        const largo = contador >= ciclo;
        ultimo = { numero: Math.min(contador, ciclo), largo }; // «3 de 2» se muestra como «2 de 2»
        if (largo) contador = 0;
    }
    if (sesion.resultado !== "completado") {
        // En curso o interrumpido: es el siguiente después de los completados, con su ciclo de tope.
        return { numero_en_ciclo: Math.min(contador + 1, sesion.pomodoros_por_ciclo) };
    }
    const segundos = ultimo.largo ? sesion.descanso_largo_planeado_segundos : sesion.descanso_planeado_segundos;
    return {
        numero_en_ciclo: ultimo.numero,
        completados_en_ciclo: ultimo.numero,
        descanso_largo: ultimo.largo,
        descanso_minutos: Math.round(segundos / 60), // el descanso de ESTA sesión (su copia)
    };
}

/**
 * Agrega la posición en el ciclo (RN-12). Lee los completados del usuario el mismo día (de
 * Colombia) en que empezó esta sesión, hasta ella (por inicio, y por id si empezaron en el
 * mismo segundo), con el ciclo de cada uno, y los recorre en posicionEnCiclo. Se cuenta el
 * día del inicio, no el de hoy: uno que empieza a las 11:50 p. m. cuenta para el día en que
 * empezó. Son pocas filas por día. Nada extra se guarda.
 * @returns {Promise<Sesion|null>}
 */
async function conCiclo(sesion, conexion = pool) {
    if (!sesion) return null;
    const [completados] = await conexion.execute(
        `SELECT o.pomodoros_por_ciclo
         FROM sesiones_pomodoro s
         JOIN sesiones_pomodoro o
           ON o.usuario_id = s.usuario_id AND o.resultado = 'completado' AND o.estado = 'activo'
          AND o.inicio >= DATE(s.inicio) AND o.inicio < DATE(s.inicio) + INTERVAL 1 DAY
          AND (o.inicio < s.inicio OR (o.inicio = s.inicio AND o.id <= s.id))
         WHERE s.id = ?
         ORDER BY o.inicio, o.id`,
        [sesion.id],
    );
    return { ...sesion, ...posicionEnCiclo(completados, sesion) };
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

const VENCIDA = "AND inicio + INTERVAL duracion_planeada_segundos SECOND <= NOW()";

/**
 * Cierra la sesión `id` en su propia transacción, con el orden de bloqueo de todo el proyecto
 * (SDD §4.6): primero la TAREA y después la SESIÓN, como iniciar, completar y eliminar.
 * `id` y `tareaId` se leen ANTES, fuera de la transacción: dentro, la primera consulta ya bloquea
 * (un SELECT normal seguido de un FOR UPDATE es el patrón que da 1020). Ya con los dos bloqueos
 * se vuelve a comprobar que siga en curso (y `condicionExtra`, por ejemplo vencida). Si otra
 * petición la cerró mientras tanto, no es un error: devuelve false y no cambia nada.
 * La tarea se bloquea por id, esté completada o eliminada: su estado no cambia nada aquí.
 * @returns {Promise<boolean>} true si esta llamada la cerró
 */
async function cerrarConBloqueos(id, tareaId, usuarioId, condicionExtra = "") {
    const conexion = await pool.getConnection();
    try {
        await conexion.beginTransaction();
        await conexion.execute("SELECT id FROM tareas WHERE id = ? AND usuario_id = ? FOR UPDATE", [tareaId, usuarioId]);
        const [sigue] = await conexion.execute(
            `SELECT id FROM sesiones_pomodoro WHERE id = ? AND resultado = 'en_curso'${condicionExtra && " " + condicionExtra} FOR UPDATE`, [id]);
        let cerro = false;
        if (sigue.length === 1) {
            const [resultado] = await conexion.execute(`UPDATE sesiones_pomodoro SET ${SET_TERMINAR} WHERE id = ?`, [id]);
            cerro = resultado.affectedRows === 1;
        }
        await conexion.commit();
        return cerro;
    } catch (error) {
        await conexion.rollback();
        throw error;
    } finally {
        conexion.release();
    }
}

// ---------- Operaciones ----------

/**
 * RN-09: cierra el pomodoro VENCIDO del usuario (más tiempo en curso que su duración planeada)
 * como completado, con la duración planeada de su copia (1500 s con los de fábrica, 3000 s si
 * se inició con 50 min) y fin = inicio + esa duración. Se llama al empezar cada operación de pomodoros.
 * Primero se busca cuál es, sin transacción ni bloqueos (para poder decir cuál se cerró,
 * meta.cerrado). Solo si hay uno vencido se abre la transacción: GET /pomodoros/activo se
 * consulta seguido y, sin vencido, no bloquea nada. Se cierra con cerrarConBloqueos (primero
 * la tarea, después la sesión, SDD §4.6), repitiendo las condiciones: si dos peticiones llegan
 * a la vez, solo una lo cierra y la otra sigue normal, sin error.
 * @returns {Promise<Sesion|null>} la sesión que se cerró ahora, o null
 */
export async function cerrarVencidos(usuarioId) {
    const [filas] = await pool.execute(
        `SELECT id, tarea_id FROM sesiones_pomodoro
         WHERE usuario_id = ? AND resultado = 'en_curso' AND estado = 'activo' ${VENCIDA}`,
        [usuarioId],
    );
    if (filas.length === 0) return null;
    const { id, tarea_id: tareaId } = filas[0];
    const cerro = await cerrarConBloqueos(id, tareaId, usuarioId, VENCIDA);
    // Se lee después del COMMIT, ya sin bloqueos ni transacción.
    return cerro ? conCiclo(await buscarPorId(id)) : null;
}

/**
 * RF-42, RF-43: el pomodoro en curso del usuario, después de cerrar el vencido.
 * @returns {Promise<{activo: Sesion|null, cerrado: Sesion|null}>}
 */
export async function activo(usuarioId) {
    const cerrado = await cerrarVencidos(usuarioId);
    return { activo: await conCiclo(await buscarEnCurso(usuarioId)), cerrado };
}

// ---------- Configuración (SDD 1.20, ADR-021, RN-13) ----------

// Las cuatro columnas, en el mismo orden que CAMPOS (config/pomodoro.js).
const COLUMNAS_CONFIG = {
    trabajo_minutos: "pomodoro_trabajo_minutos",
    descanso_minutos: "pomodoro_descanso_minutos",
    descanso_largo_minutos: "pomodoro_descanso_largo_minutos",
    pomodoros_por_ciclo: "pomodoro_ciclo",
};
const SET_CONFIG = CAMPOS.map((campo) => `${COLUMNAS_CONFIG[campo]} = ?`).join(", ");
const SET_CONFIG_NULL = CAMPOS.map((campo) => `${COLUMNAS_CONFIG[campo]} = NULL`).join(", ");
const valoresConfig = (valores) => CAMPOS.map((campo) => valores[campo]);

/** Las cuatro columnas de una fila (con prefijo t_ o u_) como objeto, o null si están vacías. */
function leerConfig(fila, prefijo) {
    const valores = Object.fromEntries(CAMPOS.map((campo) => [campo, fila[prefijo + COLUMNAS_CONFIG[campo]]]));
    // El CHECK de la base garantiza «las cuatro o ninguna»: basta mirar una.
    return valores.trabajo_minutos === null ? null : valores;
}

/**
 * RF-50: la configuración guardada de una tarea activa del usuario y la general del usuario,
 * para que el modal se llene. Una tarea completada también responde (iniciar dirá 409).
 * @returns {Promise<{propios: object|null, generales: object|null}|null>} null si no existe o no es suya
 */
export async function configuracion(usuarioId, tareaUuid) {
    const columnas = (alias) => Object.values(COLUMNAS_CONFIG).map((c) => `${alias}.${c} AS ${alias}_${c}`).join(", ");
    const [filas] = await pool.execute(
        `SELECT ${columnas("t")}, ${columnas("u")}
         FROM tareas t JOIN usuarios u ON u.id = t.usuario_id
         WHERE t.uuid = ? AND t.usuario_id = ? AND t.estado = 'activo'`,
        [tareaUuid, usuarioId],
    );
    if (filas.length === 0) return null;
    return { propios: leerConfig(filas[0], "t_"), generales: leerConfig(filas[0], "u_") };
}

/**
 * Guarda el cambio de configuración pedido (dentro de la transacción de iniciar).
 *   - "tarea" (Solo esta tarea): los cuatro valores en la tarea.
 *   - "todas" (Todas mis tareas): los cuatro como generales del usuario, y la tarea desde la
 *     que se abrió deja sus propios (NULL) para seguir lo que se acaba de elegir (ADR-021 §6).
 *     Las demás tareas con valores propios los conservan.
 *   - "restablecer": la tarea deja sus propios (NULL) y vuelve a los generales o a fábrica (§7).
 * Son UPDATE, nunca DELETE: «no tener valores propios» es tener NULL.
 */
async function guardarCambio(conexion, cambio, tareaId, usuarioId) {
    if (cambio.tipo === "restablecer") {
        await conexion.execute(`UPDATE tareas SET ${SET_CONFIG_NULL} WHERE id = ?`, [tareaId]);
    } else if (cambio.tipo === "guardar" && cambio.guardarEn === "tarea") {
        await conexion.execute(`UPDATE tareas SET ${SET_CONFIG} WHERE id = ?`, [...valoresConfig(cambio.valores), tareaId]);
    } else if (cambio.tipo === "guardar" && cambio.guardarEn === "todas") {
        await conexion.execute(`UPDATE usuarios SET ${SET_CONFIG} WHERE id = ?`, [...valoresConfig(cambio.valores), usuarioId]);
        await conexion.execute(`UPDATE tareas SET ${SET_CONFIG_NULL} WHERE id = ?`, [tareaId]);
    }
}

/**
 * RF-40, RF-41, RF-51, RN-13: guarda el cambio de configuración (si llegó uno) e inicia un
 * pomodoro en una tarea activa, pendiente y del usuario, TODO EN UNA TRANSACCIÓN: si el inicio
 * falla (404, 409 o el índice de «uno en curso»), ROLLBACK y la configuración queda como estaba.
 *
 * Orden de bloqueo: primero la tarea (FOR UPDATE) y después la sesión, el mismo de
 * tarea.model.js al eliminar o completar. Así un «eliminar» simultáneo espera, o hace esperar
 * a este, y nunca queda un pomodoro en curso en una tarea eliminada.
 *
 * La duración sale de la base, no del cliente: el INSERT … SELECT copia a la sesión
 * COALESCE(tarea, general del usuario, fábrica), en minutos × 60. Como las columnas son
 * «las cuatro o ninguna», el resultado nunca mezcla dos niveles.
 *
 * @param {{tipo:"ninguno"}|{tipo:"restablecer"}|{tipo:"guardar", guardarEn:"tarea"|"todas", valores:object}} [cambio]
 * @returns {Promise<{sesion: Sesion} | {error: string, enCurso?: Sesion|null}>}
 */
export async function iniciar(usuarioId, tareaUuid, cambio = { tipo: "ninguno" }) {
    // Fuera de la transacción: cerrar un vencido es verdad pase lo que pase con este inicio (RN-09).
    await cerrarVencidos(usuarioId);

    const conexion = await pool.getConnection();
    let sesionId;
    try {
        await conexion.beginTransaction();

        const [tareas] = await conexion.execute(
            "SELECT id, completada FROM tareas WHERE uuid = ? AND usuario_id = ? AND estado = 'activo' FOR UPDATE",
            [tareaUuid, usuarioId],
        );
        if (tareas.length === 0 || tareas[0].completada === 1) {
            await conexion.rollback();
            return { error: tareas.length === 0 ? ERROR.TAREA_NO_EXISTE : ERROR.TAREA_COMPLETADA };
        }
        const tareaId = tareas[0].id;

        await guardarCambio(conexion, cambio, tareaId, usuarioId);

        const columna = (campo) => `COALESCE(t.${COLUMNAS_CONFIG[campo]}, u.${COLUMNAS_CONFIG[campo]}, ?)`;
        try {
            const [resultado] = await conexion.execute(
                `INSERT INTO sesiones_pomodoro (uuid, usuario_id, tarea_id, duracion_planeada_segundos,
                     descanso_planeado_segundos, descanso_largo_planeado_segundos, pomodoros_por_ciclo)
                 SELECT ?, t.usuario_id, t.id,
                        ${columna("trabajo_minutos")} * 60,
                        ${columna("descanso_minutos")} * 60,
                        ${columna("descanso_largo_minutos")} * 60,
                        ${columna("pomodoros_por_ciclo")}
                 FROM tareas t JOIN usuarios u ON u.id = t.usuario_id
                 WHERE t.id = ?`,
                [randomUUID(), ...valoresConfig(FABRICA), tareaId],
            );
            sesionId = resultado.insertId;
        } catch (error) {
            // Solo el índice de "uno en curso"; cualquier otro error sigue al catch de abajo.
            if (error.code === "ER_DUP_ENTRY" && error.sqlMessage?.includes("uq_sesiones_pomodoro_en_curso")) {
                await conexion.rollback(); // deshace también el cambio de configuración
                return { error: ERROR.YA_HAY_UNO_EN_CURSO, enCurso: await buscarEnCurso(usuarioId) };
            }
            throw error;
        }

        await conexion.commit();
    } catch (error) {
        await conexion.rollback();
        throw error;
    } finally {
        conexion.release();
    }
    return { sesion: await conCiclo(await buscarPorId(sesionId)) };
}

/**
 * RF-44: termina el pomodoro del usuario. Queda interrumpido antes de su duración planeada y
 * completado desde ella (nunca más que la planeada de su copia). NO llama antes a cerrarVencidos: SET_TERMINAR ya
 * cierra un vencido igual que RN-09, y así terminar justo al llegar a 0 no responde
 * «ya terminado» por haberlo cerrado un instante antes.
 *
 * Orden de bloqueo (SDD §4.6): primero la TAREA y después la SESIÓN, el mismo de eliminar,
 * completar e iniciar. Antes, terminar tomaba la sesión directo y completar o eliminar su tarea
 * tomaban el índice de la sesión y luego la fila: pedían lo mismo en orden contrario, y MariaDB
 * deshacía uno (1213). Ahora el que llega segundo espera en la tarea.
 *
 * El tarea_id se lee ANTES de abrir la transacción. Dentro, la primera consulta ya bloquea: un
 * SELECT normal dentro, seguido de un FOR UPDATE, es el patrón que da 1020. Ya con los dos
 * bloqueos se vuelve a mirar si la sesión sigue en curso: si otra petición la cerró mientras
 * tanto (terminar en otra pestaña, completar o eliminar la tarea), responde lo mismo que antes,
 * «ya terminado». La tarea se bloquea por id, esté completada o eliminada: su estado no cambia
 * la respuesta.
 * @returns {Promise<{sesion: Sesion} | {error: string}>}
 */
export async function terminar(usuarioId, uuid) {
    const [filas] = await pool.execute(
        "SELECT id, tarea_id, resultado FROM sesiones_pomodoro WHERE uuid = ? AND usuario_id = ? AND estado = 'activo'",
        [uuid, usuarioId],
    );
    if (filas.length === 0) return { error: ERROR.NO_EXISTE };
    const { id, tarea_id: tareaId } = filas[0];
    if (filas[0].resultado !== "en_curso") return { error: ERROR.YA_TERMINADA };

    const cerrada = await cerrarConBloqueos(id, tareaId, usuarioId);
    // Se lee después del COMMIT, ya sin bloqueos ni transacción.
    return cerrada ? { sesion: await conCiclo(await buscarPorId(id)) } : { error: ERROR.YA_TERMINADA };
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

/**
 * Un pomodoro de ejemplo de la demo (iteración 9), dentro de la transacción de usuario.crearDemo:
 * completado, con la duración de fábrica, hace `haceDias` días a la hora `hora` (hora de Colombia).
 * @param {import("mysql2/promise").PoolConnection} conexion
 * @param {{haceDias:number, hora:string}} pomodoro hora como "09:30:00"
 */
export async function crearDeEjemplo(conexion, usuarioId, tareaId, { haceDias, hora }) {
    const segundos = FABRICA.trabajo_minutos * 60;
    await conexion.execute(
        `INSERT INTO sesiones_pomodoro (uuid, usuario_id, tarea_id, inicio, duracion_planeada_segundos, fin, duracion_segundos, resultado)
         VALUES (?, ?, ?, TIMESTAMP(CURDATE() - INTERVAL ? DAY, ?), ?, TIMESTAMP(CURDATE() - INTERVAL ? DAY, ?) + INTERVAL ? SECOND, ?, 'completado')`,
        [randomUUID(), usuarioId, tareaId, haceDias, hora, segundos, haceDias, hora, segundos, segundos],
    );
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
