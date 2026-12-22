-- 2026-12-21-sesiones-pomodoro_revertir.sql — Deshace 2026-12-21-sesiones-pomodoro.sql.
--
-- ⚠ BORRA TODOS LOS TIEMPOS GUARDADOS (todas las sesiones de pomodoro de todos los usuarios).
--   Antes de usarla en la base real: respaldo de la base y exportar los tiempos.
--   Las tareas, los usuarios y log_accesos NO se tocan: nada depende de esta tabla.
--
-- La ejecuta un ADMINISTRADOR, nombrando la base:
--   mariadb -u root -p -P 3307 task_manager_test < database/migraciones/2026-12-21-sesiones-pomodoro_revertir.sql
--
-- Se puede repetir sin miedo: DROP TABLE IF EXISTS no falla si la tabla ya no está.

DROP TABLE IF EXISTS sesiones_pomodoro;
