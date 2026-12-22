-- 2026-12-21-sesiones-pomodoro.sql — Iteración 11 (SDD 1.17 §4.3, ADR-019).
--
-- Agrega la tabla sesiones_pomodoro a una base que YA existe (task_manager o task_manager_test).
-- Las bases nuevas no la necesitan: schema.sql ya trae la tabla.
--
-- La ejecuta un ADMINISTRADOR (root en local, phpMyAdmin en Hostinger): el usuario de la app
-- no tiene CREATE. Siempre se nombra la base al final del comando:
--   mariadb -u root -p -P 3307 task_manager_test < database/migraciones/2026-12-21-sesiones-pomodoro.sql
--
-- Antes de aplicarla en la base real: respaldo (estándar de despliegue §4).
-- Para volver atrás: 2026-12-21-sesiones-pomodoro_revertir.sql
--
-- ⚠ IF NOT EXISTS solo evita el error si la tabla ya está; NO la actualiza. Si ya existe una
--   sesiones_pomodoro con otra estructura (por ejemplo, una versión anterior de este archivo con
--   otra regla CHECK), este archivo no la cambia y no avisa. En ese caso:
--     - en la base de pruebas: se ejecuta la reversión y luego este archivo;
--     - en la base real: NO se revierte (borraría los tiempos); se escribe una migración nueva
--       con ALTER TABLE y su propia reversión.
--   Después de aplicarla se comprueba la estructura (SHOW CREATE TABLE sesiones_pomodoro).
--
-- Permisos: el usuario task_manager tiene SELECT, INSERT, UPDATE sobre task_manager.*
-- (database/usuario-app.sql). El * incluye esta tabla: no hace falta otro GRANT, y sigue sin DELETE.
--
-- Llaves foráneas con ON DELETE RESTRICT y sin ON UPDATE (RESTRICT por defecto). Nunca CASCADE
-- ni SET NULL: usuario_id alimenta la columna generada en_curso_de, y MariaDB no permite que una
-- acción de llave foránea cambie una columna de la que depende una columna generada STORED.
-- Además, borrar o anular el dueño perdería los tiempos (RF-16).

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;
SET time_zone = '-05:00';

CREATE TABLE IF NOT EXISTS sesiones_pomodoro (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  uuid CHAR(36) NOT NULL,
  usuario_id INT UNSIGNED NOT NULL,
  tarea_id INT UNSIGNED NOT NULL,
  inicio DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  duracion_planeada_segundos SMALLINT UNSIGNED NOT NULL DEFAULT 1500,
  fin DATETIME NULL,
  duracion_segundos SMALLINT UNSIGNED NULL,
  resultado VARCHAR(12) NOT NULL DEFAULT 'en_curso',
  -- Columna generada: la calcula la base, nadie la escribe. Vale el usuario_id mientras el
  -- pomodoro está en curso y NULL cuando termina. Con el UNIQUE de abajo, un usuario no puede
  -- tener dos pomodoros en curso (RN-07), aunque lleguen dos peticiones al mismo tiempo.
  en_curso_de INT UNSIGNED AS (IF(resultado = 'en_curso', usuario_id, NULL)) STORED,
  estado VARCHAR(8) NOT NULL DEFAULT 'activo',
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_sesiones_pomodoro_uuid UNIQUE (uuid),
  CONSTRAINT uq_sesiones_pomodoro_en_curso UNIQUE (en_curso_de),
  CONSTRAINT fk_sesiones_pomodoro_usuarios FOREIGN KEY (usuario_id)
    REFERENCES usuarios(id) ON DELETE RESTRICT,
  CONSTRAINT fk_sesiones_pomodoro_tareas FOREIGN KEY (tarea_id)
    REFERENCES tareas(id) ON DELETE RESTRICT,
  CONSTRAINT chk_sesiones_pomodoro_resultado CHECK (resultado IN ('en_curso', 'completado', 'interrumpido')),
  -- En curso: sin fin y sin duración. Cerrado (completado o interrumpido): con los dos.
  CONSTRAINT chk_sesiones_pomodoro_cierre CHECK (
    (resultado = 'en_curso' AND fin IS NULL AND duracion_segundos IS NULL)
    OR
    (resultado <> 'en_curso' AND fin IS NOT NULL AND duracion_segundos IS NOT NULL)
  ),
  CONSTRAINT chk_sesiones_pomodoro_duracion CHECK (duracion_segundos IS NULL OR duracion_segundos <= duracion_planeada_segundos),
  CONSTRAINT chk_sesiones_pomodoro_estado CHECK (estado IN ('activo', 'inactivo')),
  INDEX idx_sesiones_pomodoro_usuario (usuario_id, resultado, inicio),
  INDEX idx_sesiones_pomodoro_tarea (tarea_id, resultado)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
