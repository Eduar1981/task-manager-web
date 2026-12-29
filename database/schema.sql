-- schema.sql — Estructura de la base de datos de task-manager-web (SDD §4.3, etapa 6).
--
-- Se ejecuta con un usuario administrador (root en local, el panel en Hostinger),
-- una vez por base de datos. Se puede repetir sin miedo: CREATE TABLE IF NOT EXISTS
-- no toca las tablas que ya existen.
--
--   mariadb -u root -p task_manager      < database/schema.sql
--   mariadb -u root -p task_manager_test < database/schema.sql
--
-- Estándar de base de datos: InnoDB, utf8mb4_unicode_ci, `estado` con CHECK e índice,
-- uuid público, llaves foráneas ON DELETE RESTRICT, actualizado_en nulo hasta el primer cambio.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;
SET time_zone = '-05:00';

CREATE TABLE IF NOT EXISTS usuarios (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  uuid CHAR(36) NOT NULL,
  nombre VARCHAR(100) NOT NULL,
  correo VARCHAR(150) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  -- Iteración 11 (ADR-021): configuración general del pomodoro. NULL = valores de fábrica.
  pomodoro_trabajo_minutos TINYINT UNSIGNED NULL DEFAULT NULL,
  pomodoro_descanso_minutos TINYINT UNSIGNED NULL DEFAULT NULL,
  pomodoro_descanso_largo_minutos TINYINT UNSIGNED NULL DEFAULT NULL,
  pomodoro_ciclo TINYINT UNSIGNED NULL DEFAULT NULL,
  -- Iteración 9 (ADR-022): cuenta temporal de demo. Una cuenta real tiene 0 y NULL.
  -- En una base que ya existe se agregan con database/migraciones/2026-12-28-cuentas-demo.sql.
  es_demo TINYINT(1) NOT NULL DEFAULT 0,
  vence_en DATETIME NULL DEFAULT NULL,
  estado VARCHAR(8) NOT NULL DEFAULT 'activo',
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_usuarios_uuid UNIQUE (uuid),
  CONSTRAINT uq_usuarios_correo UNIQUE (correo),
  CONSTRAINT chk_usuarios_estado CHECK (estado IN ('activo', 'inactivo')),
  -- Las cuatro o ninguna. Un CHECK acepta cuando la condición da NULL: por eso IS NOT NULL en las cuatro.
  CONSTRAINT chk_usuarios_pomodoro CHECK (
    (pomodoro_trabajo_minutos IS NULL AND pomodoro_descanso_minutos IS NULL
     AND pomodoro_descanso_largo_minutos IS NULL AND pomodoro_ciclo IS NULL)
    OR
    (pomodoro_trabajo_minutos IS NOT NULL AND pomodoro_descanso_minutos IS NOT NULL
     AND pomodoro_descanso_largo_minutos IS NOT NULL AND pomodoro_ciclo IS NOT NULL
     AND pomodoro_trabajo_minutos BETWEEN 1 AND 120 AND pomodoro_descanso_minutos BETWEEN 1 AND 60
     AND pomodoro_descanso_largo_minutos BETWEEN 1 AND 60 AND pomodoro_ciclo BETWEEN 2 AND 10)
  ),
  -- Una cuenta real nunca vence; una demo siempre vence.
  CONSTRAINT chk_usuarios_demo CHECK (
    (es_demo = 0 AND vence_en IS NULL) OR (es_demo = 1 AND vence_en IS NOT NULL)),
  INDEX idx_usuarios_estado (estado),
  -- La limpieza de las demos vencidas y el conteo de las vigentes.
  INDEX idx_usuarios_demo (es_demo, vence_en)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tareas (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  uuid CHAR(36) NOT NULL,
  usuario_id INT UNSIGNED NOT NULL,
  titulo VARCHAR(150) NOT NULL,
  descripcion TEXT NULL,
  prioridad ENUM('baja','media','alta') NOT NULL DEFAULT 'media',
  fecha_inicio DATE NOT NULL,
  fecha_fin_estimada DATE NULL,
  completada TINYINT(1) NOT NULL DEFAULT 0,
  completada_en DATETIME NULL,
  -- Iteración 11 (ADR-021): configuración propia del pomodoro. NULL = usa la general del usuario.
  pomodoro_trabajo_minutos TINYINT UNSIGNED NULL DEFAULT NULL,
  pomodoro_descanso_minutos TINYINT UNSIGNED NULL DEFAULT NULL,
  pomodoro_descanso_largo_minutos TINYINT UNSIGNED NULL DEFAULT NULL,
  pomodoro_ciclo TINYINT UNSIGNED NULL DEFAULT NULL,
  estado VARCHAR(8) NOT NULL DEFAULT 'activo',
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_tareas_uuid UNIQUE (uuid),
  CONSTRAINT fk_tareas_usuarios FOREIGN KEY (usuario_id)
    REFERENCES usuarios(id) ON DELETE RESTRICT,
  CONSTRAINT chk_tareas_estado CHECK (estado IN ('activo', 'inactivo')),
  CONSTRAINT chk_tareas_fechas CHECK (fecha_fin_estimada IS NULL OR fecha_fin_estimada >= fecha_inicio),
  CONSTRAINT chk_tareas_pomodoro CHECK (
    (pomodoro_trabajo_minutos IS NULL AND pomodoro_descanso_minutos IS NULL
     AND pomodoro_descanso_largo_minutos IS NULL AND pomodoro_ciclo IS NULL)
    OR
    (pomodoro_trabajo_minutos IS NOT NULL AND pomodoro_descanso_minutos IS NOT NULL
     AND pomodoro_descanso_largo_minutos IS NOT NULL AND pomodoro_ciclo IS NOT NULL
     AND pomodoro_trabajo_minutos BETWEEN 1 AND 120 AND pomodoro_descanso_minutos BETWEEN 1 AND 60
     AND pomodoro_descanso_largo_minutos BETWEEN 1 AND 60 AND pomodoro_ciclo BETWEEN 2 AND 10)
  ),
  INDEX idx_tareas_usuario (usuario_id, estado, completada, fecha_fin_estimada)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS log_accesos (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT UNSIGNED NULL,
  usuario_intentado VARCHAR(150) NULL,
  evento VARCHAR(30) NOT NULL,
  detalle VARCHAR(255) NULL,
  ip VARCHAR(45) NULL,
  navegador VARCHAR(255) NULL,
  fecha_hora DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_log_accesos_usuario (usuario_id),
  INDEX idx_log_accesos_evento (evento),
  INDEX idx_log_accesos_fecha (fecha_hora)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Iteración 11: sesiones de pomodoro (RF-40 a RF-47, ADR-019). En una base que ya existe
-- se agrega con database/migraciones/2026-12-21-sesiones-pomodoro.sql, y las columnas de la
-- configuración (en usuarios, tareas y esta tabla) con 2026-12-24-configuracion-pomodoro.sql (ADR-021).
CREATE TABLE IF NOT EXISTS sesiones_pomodoro (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  uuid CHAR(36) NOT NULL,
  usuario_id INT UNSIGNED NOT NULL,
  tarea_id INT UNSIGNED NOT NULL,
  inicio DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  duracion_planeada_segundos SMALLINT UNSIGNED NOT NULL DEFAULT 1500,
  -- Copia de lo que usó la sesión (RN-13): cambiar la configuración después no la toca.
  descanso_planeado_segundos SMALLINT UNSIGNED NOT NULL DEFAULT 300,
  descanso_largo_planeado_segundos SMALLINT UNSIGNED NOT NULL DEFAULT 900,
  pomodoros_por_ciclo TINYINT UNSIGNED NOT NULL DEFAULT 4,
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
  CONSTRAINT chk_sesiones_pomodoro_planeado CHECK (
    duracion_planeada_segundos BETWEEN 60 AND 7200
    AND descanso_planeado_segundos BETWEEN 60 AND 3600
    AND descanso_largo_planeado_segundos BETWEEN 60 AND 3600
    AND pomodoros_por_ciclo BETWEEN 2 AND 10
  ),
  INDEX idx_sesiones_pomodoro_usuario (usuario_id, resultado, inicio),
  INDEX idx_sesiones_pomodoro_tarea (tarea_id, resultado)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Hasta la etapa 7 aquí se creaba un "Usuario de prueba" (id 1) dueño de las tareas, porque
-- no había login. Desde la etapa 9 ya no se crea: las cuentas salen del registro. En las bases
-- que ya lo tenían quedó inactivo (database/pasar-tareas-de-prueba.sql) y no estorba.
