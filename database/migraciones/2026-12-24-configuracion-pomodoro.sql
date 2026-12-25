-- 2026-12-24-configuracion-pomodoro.sql — Iteración 11, paso 3 (SDD 1.20 §4.2, ADR-021, RF-50, RF-51, RN-13).
--
-- Agrega a una base que YA existe (task_manager o task_manager_test):
--   - en usuarios: la configuración GENERAL del pomodoro («Todas mis tareas»);
--   - en tareas: la configuración PROPIA de cada tarea («Solo esta tarea»);
--   - en sesiones_pomodoro: la copia de los descansos y del ciclo con que se inició cada sesión.
-- Las bases nuevas no la necesitan: schema.sql ya trae estas columnas.
--
-- La ejecuta un ADMINISTRADOR (root en local, phpMyAdmin en Hostinger): el usuario de la app
-- no tiene ALTER. Siempre se nombra la base al final del comando:
--   mariadb -u root -p -P 3307 task_manager_test < database/migraciones/2026-12-24-configuracion-pomodoro.sql
--
-- Antes de aplicarla en la base real: respaldo (estándar de despliegue §4).
-- Para volver atrás: 2026-12-24-configuracion-pomodoro_revertir.sql
--
-- Qué pasa con los datos que ya existen:
--   - usuarios y tareas quedan con las 4 columnas en NULL: usan los valores de fábrica
--     (25, 5, 15 y 4, en src/config/pomodoro.js), igual que hoy.
--   - las sesiones ya guardadas quedan con 300 s, 900 s y 4, que es lo que usaron
--     (antes de esta migración los descansos y el ciclo eran fijos).
--   - No se borra ni se cambia ninguna fila.
--
-- Se puede repetir sin miedo:
--   - ADD COLUMN IF NOT EXISTS no falla si la columna ya está. ⚠ Tampoco la actualiza: si una
--     columna existe con otro tipo, este archivo no la cambia. Después de aplicarla se
--     comprueba la estructura (SHOW CREATE TABLE).
--   - Las reglas CHECK se quitan (DROP CONSTRAINT IF EXISTS) y se vuelven a crear, así que
--     siempre quedan con la definición de este archivo.
-- ⚠ IF NOT EXISTS / IF EXISTS en ALTER TABLE es de MariaDB (local 10.11). MySQL 8 no lo tiene:
--   si la base de Hostinger es MySQL, hay que quitarlos y aplicar el archivo una sola vez.
--
-- Regla «las cuatro o ninguna» (chk_usuarios_pomodoro, chk_tareas_pomodoro):
--   un CHECK RECHAZA solo cuando su condición da FALSO; si da NULL, ACEPTA la fila.
--   Con una sola columna vacía, (40 BETWEEN 1 AND 120 AND NULL BETWEEN 1 AND 60 ...) da NULL,
--   y «falso OR NULL» = NULL: la fila pasaría. Por eso la segunda rama exige IS NOT NULL en las
--   cuatro columnas además de los rangos: así da falso y la fila se rechaza (ADR-021).
--
-- Permisos: el usuario task_manager tiene SELECT, INSERT, UPDATE sobre task_manager.*
-- (database/usuario-app.sql). Esos permisos cubren las columnas nuevas: no hace falta otro GRANT.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;
SET time_zone = '-05:00';

-- 1) usuarios: configuración general (NULL = valores de fábrica).
ALTER TABLE usuarios
  ADD COLUMN IF NOT EXISTS pomodoro_trabajo_minutos TINYINT UNSIGNED NULL DEFAULT NULL AFTER password_hash,
  ADD COLUMN IF NOT EXISTS pomodoro_descanso_minutos TINYINT UNSIGNED NULL DEFAULT NULL AFTER pomodoro_trabajo_minutos,
  ADD COLUMN IF NOT EXISTS pomodoro_descanso_largo_minutos TINYINT UNSIGNED NULL DEFAULT NULL AFTER pomodoro_descanso_minutos,
  ADD COLUMN IF NOT EXISTS pomodoro_ciclo TINYINT UNSIGNED NULL DEFAULT NULL AFTER pomodoro_descanso_largo_minutos;

ALTER TABLE usuarios DROP CONSTRAINT IF EXISTS chk_usuarios_pomodoro;

ALTER TABLE usuarios
  ADD CONSTRAINT chk_usuarios_pomodoro CHECK (
    (pomodoro_trabajo_minutos IS NULL AND pomodoro_descanso_minutos IS NULL
     AND pomodoro_descanso_largo_minutos IS NULL AND pomodoro_ciclo IS NULL)
    OR
    (pomodoro_trabajo_minutos IS NOT NULL AND pomodoro_descanso_minutos IS NOT NULL
     AND pomodoro_descanso_largo_minutos IS NOT NULL AND pomodoro_ciclo IS NOT NULL
     AND pomodoro_trabajo_minutos BETWEEN 1 AND 120 AND pomodoro_descanso_minutos BETWEEN 1 AND 60
     AND pomodoro_descanso_largo_minutos BETWEEN 1 AND 60 AND pomodoro_ciclo BETWEEN 2 AND 10)
  );

-- 2) tareas: configuración propia (NULL = usa la general del usuario).
ALTER TABLE tareas
  ADD COLUMN IF NOT EXISTS pomodoro_trabajo_minutos TINYINT UNSIGNED NULL DEFAULT NULL AFTER completada_en,
  ADD COLUMN IF NOT EXISTS pomodoro_descanso_minutos TINYINT UNSIGNED NULL DEFAULT NULL AFTER pomodoro_trabajo_minutos,
  ADD COLUMN IF NOT EXISTS pomodoro_descanso_largo_minutos TINYINT UNSIGNED NULL DEFAULT NULL AFTER pomodoro_descanso_minutos,
  ADD COLUMN IF NOT EXISTS pomodoro_ciclo TINYINT UNSIGNED NULL DEFAULT NULL AFTER pomodoro_descanso_largo_minutos;

ALTER TABLE tareas DROP CONSTRAINT IF EXISTS chk_tareas_pomodoro;

ALTER TABLE tareas
  ADD CONSTRAINT chk_tareas_pomodoro CHECK (
    (pomodoro_trabajo_minutos IS NULL AND pomodoro_descanso_minutos IS NULL
     AND pomodoro_descanso_largo_minutos IS NULL AND pomodoro_ciclo IS NULL)
    OR
    (pomodoro_trabajo_minutos IS NOT NULL AND pomodoro_descanso_minutos IS NOT NULL
     AND pomodoro_descanso_largo_minutos IS NOT NULL AND pomodoro_ciclo IS NOT NULL
     AND pomodoro_trabajo_minutos BETWEEN 1 AND 120 AND pomodoro_descanso_minutos BETWEEN 1 AND 60
     AND pomodoro_descanso_largo_minutos BETWEEN 1 AND 60 AND pomodoro_ciclo BETWEEN 2 AND 10)
  );

-- 3) sesiones_pomodoro: copia de lo que usó cada sesión (RN-13). Cambiar la configuración
--    después no toca el pomodoro en curso ni las sesiones guardadas.
ALTER TABLE sesiones_pomodoro
  ADD COLUMN IF NOT EXISTS descanso_planeado_segundos SMALLINT UNSIGNED NOT NULL DEFAULT 300 AFTER duracion_planeada_segundos,
  ADD COLUMN IF NOT EXISTS descanso_largo_planeado_segundos SMALLINT UNSIGNED NOT NULL DEFAULT 900 AFTER descanso_planeado_segundos,
  ADD COLUMN IF NOT EXISTS pomodoros_por_ciclo TINYINT UNSIGNED NOT NULL DEFAULT 4 AFTER descanso_largo_planeado_segundos;

ALTER TABLE sesiones_pomodoro DROP CONSTRAINT IF EXISTS chk_sesiones_pomodoro_planeado;

-- Las 4 columnas son NOT NULL, así que aquí la condición nunca da NULL.
-- 60 a 7200 s = 1 a 120 min; 60 a 3600 s = 1 a 60 min. Las sesiones viejas (1500, 300, 900, 4) cumplen.
ALTER TABLE sesiones_pomodoro
  ADD CONSTRAINT chk_sesiones_pomodoro_planeado CHECK (
    duracion_planeada_segundos BETWEEN 60 AND 7200
    AND descanso_planeado_segundos BETWEEN 60 AND 3600
    AND descanso_largo_planeado_segundos BETWEEN 60 AND 3600
    AND pomodoros_por_ciclo BETWEEN 2 AND 10
  );
