// demo.model.js — MODELO de la limpieza de las cuentas demo vencidas (iteración 9, paso 4, ADR-022).
//
// Es el ÚNICO archivo de src/ con DELETE en SQL: la excepción a «nunca se borra» (ADR-010) vale
// solo para las cuentas demo y sus datos. tests/limpieza-demos.test.js falla si aparece un DELETE
// en cualquier otro archivo de src/.
//
// Las tres barreras de ADR-022, en CADA DELETE (no basta con una):
//   1. es_demo = 1                         solo usuario.crearDemo() la escribe;
//   2. vence_en < corte                    venció hace más de 5 minutos;
//   3. correo LIKE 'demo-%@demo.invalid'   el registro rechaza ese dominio.
// Una cuenta real tiene es_demo = 0 y vence_en NULL (CHECK chk_usuarios_demo): no cumple ninguna.
// log_accesos NO se borra: no tiene llave foránea y su historial se conserva (ADR-012).
//
// PHP: sería un DemoModel::borrarVencidas() con $pdo->beginTransaction(), tres $pdo->prepare()
// con DELETE y $pdo->commit(), o rollBack() en el catch.

import { pool } from "../config/db.js";
import { DOMINIO_DEMO } from "../config/demo.js";

/** Minutos de margen después de vencer: una petición que pasó autenticar justo antes no queda a medias. */
export const MARGEN_MINUTOS = 5;

/** El patrón del correo de toda demo (config/demo.js arma `demo-<16 caracteres>@demo.invalid`). */
export const PATRON_CORREO = `demo-%@${DOMINIO_DEMO}`;

/**
 * Borra las cuentas demo que vencieron hace más de MARGEN_MINUTOS, con sus pomodoros y sus tareas,
 * TODO EN UNA TRANSACCIÓN: si falla cualquier paso (1213, sin permiso de DELETE, la base se cae),
 * se deshace todo y el error sube a quien llama (helpers/limpieza-demos.js lo registra).
 *
 * Orden: sesiones_pomodoro → tareas → usuarios, porque las llaves foráneas son ON DELETE RESTRICT
 * (la base no deja borrar una tarea que todavía tiene tiempos, ni un usuario con tareas).
 *
 * La hora de corte sale UNA vez de SELECT NOW(), que no lee ninguna tabla: así no hay un SELECT
 * normal antes de los bloqueos (regla de SDD §4.6, por innodb_snapshot_isolation = ON).
 * STRAIGHT_JOIN obliga a empezar por usuarios (índice idx_usuarios_demo): solo se bloquean las
 * filas de las demos vencidas, nunca las de una cuenta real.
 *
 * @param {import("mysql2/promise").Pool} [base] en las pruebas se cambia por una base apagada o simulada
 * @returns {Promise<{corte: Date, usuarios: number, tareas: number, sesiones: number}>}
 */
export async function borrarVencidas(base = pool) {
    const conexion = await base.getConnection();
    try {
        await conexion.beginTransaction();
        const [[{ corte }]] = await conexion.query("SELECT NOW() - INTERVAL ? MINUTE AS corte", [MARGEN_MINUTOS]);
        const datos = [corte, PATRON_CORREO];

        const [sesiones] = await conexion.execute(
            `DELETE s FROM usuarios u STRAIGHT_JOIN sesiones_pomodoro s ON s.usuario_id = u.id
             WHERE u.es_demo = 1 AND u.vence_en < ? AND u.correo LIKE ?`,
            datos,
        );
        const [tareas] = await conexion.execute(
            `DELETE t FROM usuarios u STRAIGHT_JOIN tareas t ON t.usuario_id = u.id
             WHERE u.es_demo = 1 AND u.vence_en < ? AND u.correo LIKE ?`,
            datos,
        );
        const [usuarios] = await conexion.execute(
            `DELETE FROM usuarios
             WHERE es_demo = 1 AND vence_en < ? AND correo LIKE ?`,
            datos,
        );

        await conexion.commit();
        return { corte, usuarios: usuarios.affectedRows, tareas: tareas.affectedRows, sesiones: sesiones.affectedRows };
    } catch (error) {
        // Si la conexión ya se perdió, el rollback también falla: la base deshace sola lo que
        // no se confirmó. Se lanza el error original, que es el que explica qué pasó.
        await conexion.rollback().catch(() => {});
        throw error;
    } finally {
        conexion.release();
    }
}
