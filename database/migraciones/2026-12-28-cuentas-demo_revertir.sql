-- 2026-12-28-cuentas-demo_revertir.sql — Deshace 2026-12-28-cuentas-demo.sql.
--
-- ⚠ Si quedan cuentas demo, SE DETIENE SIN TOCAR NADA. Al quitar las columnas, una cuenta demo
--   pasaría a verse como una cuenta real y la limpieza ya no podría encontrarla. Primero se
--   espera a que la limpieza borre las demos (o se apaga la demo con DEMO_ACTIVA=false y se
--   espera a que venzan y se borren).
--
-- ⚠ Primero se vuelve al código anterior a la demo: el código que lee es_demo y vence_en
--   fallaría sin ellas.
--
-- La ejecuta un ADMINISTRADOR, nombrando la base:
--   mariadb -u root -p -P 3307 task_manager_test < database/migraciones/2026-12-28-cuentas-demo_revertir.sql
--
-- ⚠ La parada depende de que el cliente se detenga en el primer error. Así lo hacen el cliente
--   mariadb (sin --force) y phpMyAdmin. NUNCA se ejecuta con mariadb --force: seguiría con los
--   ALTER aunque la comprobación falle.
--
-- Se puede repetir sin miedo: DROP … IF EXISTS no falla si ya no están (MariaDB). Si la columna
-- es_demo ya no existe, la comprobación no la consulta y deja seguir.
-- Primero se quitan la regla CHECK y el índice, y después las columnas que usan.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;
SET time_zone = '-05:00';

-- La consulta va en un PREPARE para que la base no la revise antes de saber si la columna existe.
DELIMITER //
BEGIN NOT ATOMIC
  DECLARE demos INT DEFAULT 0;
  IF EXISTS (SELECT 1 FROM information_schema.COLUMNS
             WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'usuarios' AND COLUMN_NAME = 'es_demo') THEN
    EXECUTE IMMEDIATE 'SELECT COUNT(*) INTO @demos_por_borrar FROM usuarios WHERE es_demo = 1';
    SET demos = @demos_por_borrar;
  END IF;
  IF demos > 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Quedan cuentas demo: espera a que la limpieza las borre antes de revertir. No se cambió nada.';
  END IF;
END //
DELIMITER ;

ALTER TABLE usuarios DROP CONSTRAINT IF EXISTS chk_usuarios_demo;
ALTER TABLE usuarios DROP INDEX IF EXISTS idx_usuarios_demo;
ALTER TABLE usuarios
  DROP COLUMN IF EXISTS vence_en,
  DROP COLUMN IF EXISTS es_demo;
