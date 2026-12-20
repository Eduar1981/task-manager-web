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
  estado VARCHAR(8) NOT NULL DEFAULT 'activo',
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_usuarios_uuid UNIQUE (uuid),
  CONSTRAINT uq_usuarios_correo UNIQUE (correo),
  CONSTRAINT chk_usuarios_estado CHECK (estado IN ('activo', 'inactivo')),
  INDEX idx_usuarios_estado (estado)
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
  estado VARCHAR(8) NOT NULL DEFAULT 'activo',
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_tareas_uuid UNIQUE (uuid),
  CONSTRAINT fk_tareas_usuarios FOREIGN KEY (usuario_id)
    REFERENCES usuarios(id) ON DELETE RESTRICT,
  CONSTRAINT chk_tareas_estado CHECK (estado IN ('activo', 'inactivo')),
  CONSTRAINT chk_tareas_fechas CHECK (fecha_fin_estimada IS NULL OR fecha_fin_estimada >= fecha_inicio),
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

-- Usuario de prueba (id = 1) hasta la etapa 7.
-- Cada tarea necesita un dueño (llave foránea usuario_id → usuarios.id) y todavía no hay
-- registro ni login: el controlador usa USUARIO_DEMO_ID = 1. El password_hash no es un
-- hash bcrypt válido a propósito: con él nadie puede iniciar sesión. En la etapa 7 este
-- usuario se reemplaza por los que se registren.
-- INSERT IGNORE: si ya existe (el script se ejecutó antes), no hace nada.
INSERT IGNORE INTO usuarios (id, uuid, nombre, correo, password_hash, estado)
VALUES (1, '00000000-0000-4000-8000-000000000001', 'Usuario de prueba', 'prueba@tareas.local', '!sin-inicio-de-sesion-hasta-la-etapa-7', 'activo');
