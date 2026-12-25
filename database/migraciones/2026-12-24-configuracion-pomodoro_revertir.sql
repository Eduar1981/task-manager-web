-- 2026-12-24-configuracion-pomodoro_revertir.sql — Deshace 2026-12-24-configuracion-pomodoro.sql.
--
-- ⚠ BORRA:
--   - la configuración del pomodoro de todos los usuarios (general) y de todas las tareas (propia);
--   - la copia de los descansos y del ciclo de cada sesión guardada. Los tiempos trabajados
--     (inicio, fin, duracion_segundos, duracion_planeada_segundos) NO se borran.
--   Antes de usarla en la base real: respaldo de la base.
--
-- ⚠ Primero se vuelve al código anterior a la configuración (SDD 1.19): el código de 1.20 lee
--   estas columnas y fallaría sin ellas.
--
-- La ejecuta un ADMINISTRADOR, nombrando la base:
--   mariadb -u root -p -P 3307 task_manager_test < database/migraciones/2026-12-24-configuracion-pomodoro_revertir.sql
--
-- Se puede repetir sin miedo: DROP CONSTRAINT IF EXISTS y DROP COLUMN IF EXISTS no fallan si ya
-- no están (MariaDB; MySQL 8 no tiene IF EXISTS aquí).
-- Primero se quitan las reglas CHECK y después las columnas que esas reglas usan.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;
SET time_zone = '-05:00';

ALTER TABLE sesiones_pomodoro DROP CONSTRAINT IF EXISTS chk_sesiones_pomodoro_planeado;
ALTER TABLE sesiones_pomodoro
  DROP COLUMN IF EXISTS descanso_planeado_segundos,
  DROP COLUMN IF EXISTS descanso_largo_planeado_segundos,
  DROP COLUMN IF EXISTS pomodoros_por_ciclo;

ALTER TABLE tareas DROP CONSTRAINT IF EXISTS chk_tareas_pomodoro;
ALTER TABLE tareas
  DROP COLUMN IF EXISTS pomodoro_trabajo_minutos,
  DROP COLUMN IF EXISTS pomodoro_descanso_minutos,
  DROP COLUMN IF EXISTS pomodoro_descanso_largo_minutos,
  DROP COLUMN IF EXISTS pomodoro_ciclo;

ALTER TABLE usuarios DROP CONSTRAINT IF EXISTS chk_usuarios_pomodoro;
ALTER TABLE usuarios
  DROP COLUMN IF EXISTS pomodoro_trabajo_minutos,
  DROP COLUMN IF EXISTS pomodoro_descanso_minutos,
  DROP COLUMN IF EXISTS pomodoro_descanso_largo_minutos,
  DROP COLUMN IF EXISTS pomodoro_ciclo;
