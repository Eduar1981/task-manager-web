-- 2026-12-28-cuentas-demo.sql — Iteración 9, preparación para Hostinger, paso 2 (ADR-022, en preparación).
--
-- Agrega a una base que YA existe (task_manager o task_manager_test) las dos columnas que marcan
-- una cuenta temporal de demo: es_demo y vence_en. Las bases nuevas no la necesitan: schema.sql
-- ya las trae.
--
-- La ejecuta un ADMINISTRADOR (root en local, phpMyAdmin en Hostinger): el usuario de la app
-- no tiene ALTER. Siempre se nombra la base al final del comando, y primero en la de pruebas:
--   mariadb -u root -p -P 3307 task_manager_test < database/migraciones/2026-12-28-cuentas-demo.sql
--
-- Antes de aplicarla en la base real: respaldo (estándar de despliegue §4).
-- Para volver atrás: 2026-12-28-cuentas-demo_revertir.sql
--
-- Qué pasa con los datos que ya existen:
--   - todas las cuentas quedan con es_demo = 0 y vence_en NULL: son cuentas reales, como hoy.
--   - No se borra ni se cambia ninguna otra columna ni fila.
--
-- Se puede repetir sin miedo:
--   - ADD COLUMN IF NOT EXISTS no falla si la columna ya está. ⚠ Tampoco la actualiza: si una
--     columna existe con otro tipo, este archivo no la cambia. Después de aplicarla se
--     comprueba la estructura (SHOW CREATE TABLE usuarios).
--   - La regla CHECK y el índice se quitan (DROP … IF EXISTS) y se vuelven a crear, así que
--     siempre quedan con la definición de este archivo.
-- ⚠ IF NOT EXISTS / IF EXISTS en ALTER TABLE es de MariaDB (local 10.11, Hostinger 12.3).
--   MySQL 8 no lo tiene.
--
-- Regla «una cuenta real nunca vence; una demo siempre vence» (chk_usuarios_demo):
--   un CHECK RECHAZA solo cuando su condición da FALSO. Aquí ninguna rama puede dar NULL:
--   es_demo es NOT NULL e IS NULL / IS NOT NULL siempre dan verdadero o falso.
--
-- Índice idx_usuarios_demo (es_demo, vence_en): lo usan la limpieza de las demos vencidas
-- (WHERE es_demo = 1 AND vence_en < ?) y el conteo de las demos vigentes.
--
-- Permisos: el usuario task_manager tiene SELECT, INSERT, UPDATE sobre task_manager.*
-- (database/usuario-app.sql). Esos permisos cubren las columnas nuevas: no hace falta otro GRANT,
-- y task_manager sigue sin DELETE.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;
SET time_zone = '-05:00';

ALTER TABLE usuarios
  ADD COLUMN IF NOT EXISTS es_demo TINYINT(1) NOT NULL DEFAULT 0 AFTER pomodoro_ciclo,
  ADD COLUMN IF NOT EXISTS vence_en DATETIME NULL DEFAULT NULL AFTER es_demo;

ALTER TABLE usuarios DROP CONSTRAINT IF EXISTS chk_usuarios_demo;
ALTER TABLE usuarios ADD CONSTRAINT chk_usuarios_demo CHECK (
  (es_demo = 0 AND vence_en IS NULL) OR (es_demo = 1 AND vence_en IS NOT NULL));

ALTER TABLE usuarios DROP INDEX IF EXISTS idx_usuarios_demo;
ALTER TABLE usuarios ADD INDEX idx_usuarios_demo (es_demo, vence_en);
