// tarea.model.js — MODELO de tareas: el ÚNICO archivo que toca los datos (etapas 4 y 6).
//
// Etapa 6: el arreglo en memoria se cambió por MySQL/MariaDB. Las funciones
// tienen el mismo nombre, reciben lo mismo y devuelven lo mismo: por eso el
// controlador no cambió ni una línea (para eso eran `async` desde la etapa 4).
//
// Comparación con PHP: es la clase `TareaModel` con PDO.
//   PHP:  $st = $pdo->prepare("SELECT … WHERE uuid = ?"); $st->execute([$uuid]);
//   Node: const [filas] = await pool.execute("SELECT … WHERE uuid = ?", [uuid]);
// `execute` es una CONSULTA PREPARADA: el SQL y los datos viajan separados,
// así un título como "'; DROP TABLE tareas; --" se guarda como texto y nunca
// se ejecuta (inyección SQL imposible). Regla: jamás se pega un dato del
// usuario dentro del texto del SQL.
//
// Todas las consultas filtran por usuario_id y estado = 'activo': inexistente,
// eliminada o ajena dan lo mismo, "no existe" (RN-01, ADR-010).

import { randomUUID } from "node:crypto";
import { pool } from "../config/db.js";
import * as Sesiones from "./sesion-pomodoro.model.js";

// Misma forma que la tabla `tareas` (03-sdd.md §4.2).
/** @typedef {{id:number, uuid:string, usuario_id:number, titulo:string, descripcion:string|null, prioridad:string, fecha_inicio:string, fecha_fin_estimada:string|null, completada:boolean, completada_en:Date|null, estado:"activo"|"inactivo", creado_en:Date, actualizado_en:Date|null}} Tarea */

// Columnas explícitas, nunca SELECT * (estándar de BD): si mañana se agrega una
// columna con datos internos, no se filtra sola a la respuesta.
const COLUMNAS = `id, uuid, usuario_id, titulo, descripcion, prioridad, fecha_inicio,
    fecha_fin_estimada, completada, completada_en, estado, creado_en, actualizado_en`;

/** MySQL no tiene booleanos: TINYINT(1) llega como 0 o 1. El resto del sistema espera true/false. */
const aTarea = (fila) => (fila ? { ...fila, completada: fila.completada === 1 } : null);

// ---------- Orden (RF-18, RF-26) ----------

// RF-18 (ADR-013): pendientes primero (completada 0 antes que 1); luego por fecha
// fin estimada, con las que no tienen al final (`IS NULL` da 0 o 1); luego por
// fecha de inicio; luego las más antiguas (id). También desempata los otros órdenes.
const ORDEN_POR_DEFECTO = "completada, fecha_fin_estimada IS NULL, fecha_fin_estimada, fecha_inicio, id";

// En SQL NO se puede usar `?` para un nombre de columna ni para ASC/DESC: el `?`
// solo reemplaza VALORES. Por eso el orden sale de esta lista blanca, nunca del
// texto que envió el cliente (el validador ya lo restringió a estas claves).
const ORDENES = {
    // La intercalación utf8mb4_unicode_ci ordena sin mayúsculas ni tildes ("Ábaco" junto a "abaco").
    titulo: (dir) => `titulo ${dir}`,
    // Por importancia, no alfabético: FIELD da 1 a baja, 2 a media y 3 a alta.
    prioridad: (dir) => `FIELD(prioridad, 'baja', 'media', 'alta') ${dir}`,
    // Las que no tienen fecha van al final en las DOS direcciones.
    fecha_fin_estimada: (dir) => `fecha_fin_estimada IS NULL, fecha_fin_estimada ${dir}`,
};

function ordenSql(orden, dir) {
    if (!orden) return ORDEN_POR_DEFECTO;
    const direccion = dir === "desc" ? "DESC" : "ASC";
    return `${ORDENES[orden](direccion)}, ${ORDEN_POR_DEFECTO}`;
}

/**
 * LIKE trata `%` (cualquier texto) y `_` (un carácter) como comodines, y `\` como
 * escape. Se escapan para que buscar "100%" encuentre "100%" y no "1000".
 */
const escaparLike = (texto) => texto.replace(/[\\%_]/g, "\\$&");

// ---------- Consultas ----------

/**
 * Lista paginada de las tareas activas del usuario (RF-11, RF-12, RF-18, RF-19, RF-25, RF-26).
 * Dos consultas con el mismo WHERE: una cuenta el total (para la paginación) y otra
 * trae solo la página pedida. Nunca se traen todas las filas para recortarlas en Node.
 * @returns {Promise<{tareas: Tarea[], total: number}>}
 */
export async function listar(usuarioId, { completada, buscar, orden, dir, pagina, porPagina }) {
    const condiciones = ["usuario_id = ?", "estado = 'activo'"];
    const valores = [usuarioId];

    if (completada !== undefined) {
        condiciones.push("completada = ?");
        valores.push(completada ? 1 : 0);
    }
    if (buscar !== undefined) {
        // RF-25: en el título o la descripción; sin mayúsculas ni tildes por la intercalación.
        condiciones.push("(titulo LIKE ? OR descripcion LIKE ?)");
        const patron = `%${escaparLike(buscar)}%`;
        valores.push(patron, patron);
    }
    const where = condiciones.join(" AND ");

    const [[{ total }]] = await pool.execute(`SELECT COUNT(*) AS total FROM tareas WHERE ${where}`, valores);

    // LIMIT y OFFSET van como texto: algunas versiones de MySQL rechazan números
    // en consultas preparadas. Son enteros que ya validó el validador.
    const offset = (pagina - 1) * porPagina;
    const [filas] = await pool.execute(
        `SELECT ${COLUMNAS} FROM tareas WHERE ${where} ORDER BY ${ordenSql(orden, dir)} LIMIT ? OFFSET ?`,
        [...valores, String(porPagina), String(offset)],
    );

    return { tareas: filas.map(aTarea), total: Number(total) };
}

/**
 * Una tarea activa del usuario, o null.
 * @returns {Promise<Tarea|null>}
 */
export async function buscar(uuid, usuarioId) {
    const [filas] = await pool.execute(
        `SELECT ${COLUMNAS} FROM tareas WHERE uuid = ? AND usuario_id = ? AND estado = 'activo'`,
        [uuid, usuarioId],
    );
    return aTarea(filas[0]);
}

/**
 * Crea una tarea con los datos ya validados. El modelo pone lo que el cliente
 * nunca envía: uuid, usuario, completada y estado. La base pone id y creado_en.
 * @returns {Promise<Tarea>}
 */
export async function crear(usuarioId, datos) {
    const uuid = randomUUID();
    await pool.execute(
        `INSERT INTO tareas (uuid, usuario_id, titulo, descripcion, prioridad, fecha_inicio, fecha_fin_estimada, completada, estado)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0, 'activo')`,
        // RN-03: toda tarea nueva nace pendiente (completada = 0).
        [uuid, usuarioId, datos.titulo, datos.descripcion, datos.prioridad, datos.fecha_inicio, datos.fecha_fin_estimada],
    );
    // Se lee de vuelta para devolver lo que REALMENTE quedó guardado (id, creado_en).
    return buscar(uuid, usuarioId);
}

/**
 * Una tarea de ejemplo de la demo (iteración 9), dentro de la transacción de usuario.crearDemo.
 * Las fechas son relativas a hoy y las calcula la base (CURDATE() y NOW() en hora de Colombia).
 * Un día NULL deja la fecha vacía: CURDATE() + INTERVAL NULL DAY da NULL.
 * @param {import("mysql2/promise").PoolConnection} conexion
 * @param {import("../config/demo.js").TareaDeEjemplo} tarea
 * @returns {Promise<number>} el id de la tarea
 */
export async function crearDeEjemplo(conexion, usuarioId, tarea) {
    const completada = tarea.completadaHaceDias == null ? 0 : 1;
    const [resultado] = await conexion.execute(
        `INSERT INTO tareas (uuid, usuario_id, titulo, descripcion, prioridad, fecha_inicio, fecha_fin_estimada,
                             completada, completada_en, estado)
         VALUES (?, ?, ?, ?, ?, CURDATE() + INTERVAL ? DAY, CURDATE() + INTERVAL ? DAY, ?, NOW() - INTERVAL ? DAY, 'activo')`,
        [randomUUID(), usuarioId, tarea.titulo, tarea.descripcion ?? null, tarea.prioridad, tarea.inicioEnDias,
            tarea.finEnDias ?? null, completada, tarea.completadaHaceDias ?? null],
    );
    return resultado.insertId;
}

/**
 * Cuántas tareas tiene el usuario, CONTANDO LAS ELIMINADAS (estado inactivo): siguen ocupando
 * espacio, y así crear y eliminar en bucle no hace crecer la base (límite de la demo).
 * @returns {Promise<number>}
 */
export async function contarTodas(usuarioId) {
    const [[{ n }]] = await pool.execute("SELECT COUNT(*) AS n FROM tareas WHERE usuario_id = ?", [usuarioId]);
    return Number(n);
}

// ---------- Transacciones (iteración 11, RN-11) ----------

/**
 * Ejecuta `trabajo(conexion)` dentro de una transacción: o se guarda todo, o nada.
 * En PHP la conexión es una por petición y basta $pdo->beginTransaction(). Aquí hay un
 * POOL compartido: cada pool.execute() puede ir por otra conexión, así que se pide UNA
 * prestada, todo se hace con ella y se devuelve SIEMPRE (finally), pase lo que pase.
 */
async function enTransaccion(trabajo) {
    const conexion = await pool.getConnection();
    try {
        await conexion.beginTransaction();
        const resultado = await trabajo(conexion);
        await conexion.commit();
        return resultado;
    } catch (error) {
        await conexion.rollback();
        throw error;
    } finally {
        conexion.release();
    }
}

/**
 * Id de la tarea activa del usuario, BLOQUEANDO su fila hasta el COMMIT (FOR UPDATE).
 * Primero la tarea y luego su sesión, siempre en ese orden: un "iniciar pomodoro" que
 * llegue al mismo tiempo espera, y después ve la tarea ya eliminada o completada.
 */
async function bloquearTarea(conexion, uuid, usuarioId) {
    const [filas] = await conexion.execute(
        "SELECT id FROM tareas WHERE uuid = ? AND usuario_id = ? AND estado = 'activo' FOR UPDATE",
        [uuid, usuarioId],
    );
    return filas[0]?.id ?? null;
}

// Campos que se pueden cambiar con UPDATE (lista blanca, como el validador).
const CAMPOS_EDITABLES = ["titulo", "descripcion", "prioridad", "fecha_inicio", "fecha_fin_estimada"];

/**
 * Aplica cambios ya validados a una tarea activa del usuario.
 * ADR-013: el cierre real (completada_en) se guarda al completar y se borra al reabrir.
 * RN-11: al COMPLETARLA, su pomodoro en curso se termina en la misma transacción.
 * Reabrirla o editar otros campos no toca las sesiones.
 * @returns {Promise<{tarea: Tarea, pomodoroTerminado: object|null}|null>} null si no existe
 */
export async function actualizar(uuid, usuarioId, cambios) {
    const asignaciones = [];
    const valores = [];

    for (const campo of CAMPOS_EDITABLES) {
        if (campo in cambios) {
            asignaciones.push(`${campo} = ?`);
            valores.push(cambios[campo]);
        }
    }

    if ("completada" in cambios) {
        // OJO con el orden: MySQL aplica el SET de izquierda a derecha, y cada
        // asignación ya ve los valores nuevos de las anteriores. completada_en va
        // ANTES que completada para poder preguntar si la tarea YA estaba completada:
        //   - al completar una pendiente → NOW();
        //   - si ya estaba completada → se conserva su fecha;
        //   - al reabrir → NULL.
        asignaciones.push("completada_en = IF(?, IF(completada = 1, completada_en, NOW()), NULL)");
        asignaciones.push("completada = ?");
        const valor = cambios.completada ? 1 : 0;
        valores.push(valor, valor);
    }

    asignaciones.push("actualizado_en = NOW()");

    const pomodoroTerminado = await enTransaccion(async (conexion) => {
        const id = await bloquearTarea(conexion, uuid, usuarioId);
        if (id === null) return null;
        const terminado = cambios.completada === true
            ? await Sesiones.terminarEnCursoDeTarea(conexion, id, usuarioId)
            : null;
        await conexion.execute(`UPDATE tareas SET ${asignaciones.join(", ")} WHERE id = ?`, [...valores, id]);
        return terminado;
    });
    const tarea = await buscar(uuid, usuarioId);
    return tarea ? { tarea, pomodoroTerminado } : null;
}

/**
 * Eliminación LÓGICA (ADR-010): la tarea queda con estado 'inactivo' y deja de verse.
 * No es un DELETE: el usuario de la base ni siquiera tiene permiso de borrar filas.
 * RN-11: sus sesiones se conservan, y si tiene el pomodoro en curso se termina en la
 * misma transacción (o se eliminan las dos cosas, o ninguna).
 * @returns {Promise<{pomodoroTerminado: object|null}|null>} null si no existía o era ajena
 */
export async function inactivar(uuid, usuarioId) {
    return enTransaccion(async (conexion) => {
        const id = await bloquearTarea(conexion, uuid, usuarioId);
        if (id === null) return null;
        const pomodoroTerminado = await Sesiones.terminarEnCursoDeTarea(conexion, id, usuarioId);
        await conexion.execute("UPDATE tareas SET estado = 'inactivo', actualizado_en = NOW() WHERE id = ?", [id]);
        return { pomodoroTerminado };
    });
}
