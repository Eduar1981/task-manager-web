-- pasar-tareas-de-prueba.sql — Una sola vez, en LOCAL (etapa 7, decidido por Eduar el 2026-12-19).
--
-- Hasta la etapa 6 no había login y todas las tareas se guardaban con el
-- "Usuario de prueba" (id 1). Este script se las pasa a la cuenta que registres
-- y desactiva el usuario de prueba (eliminación lógica: no se borra).
--
-- 1. Regístrate en la app con tu correo.
-- 2. Cambia TU_CORREO por ese correo (en minúsculas). El correo no es secreto,
--    pero no hace falta subir el cambio: después de ejecutarlo, vuelve a dejar TU_CORREO.
-- 3. Ejecuta:  mariadb -u root -p task_manager < database/pasar-tareas-de-prueba.sql
--
-- Es una TRANSACCIÓN: o se hacen los dos cambios, o ninguno.
-- En PHP: $pdo->beginTransaction(); … $pdo->commit();

-- Misma intercalación que las tablas: si no, MariaDB no puede comparar @correo con
-- la columna correo ("Illegal mix of collations").
SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

SET @correo = 'TU_CORREO';
SET @destino = (SELECT id FROM usuarios WHERE correo = @correo AND estado = 'activo');

START TRANSACTION;

-- Si @destino es NULL (el correo no existe), ninguna tarea cambia: usuario_id no admite NULL
-- y el WHERE exige que @destino exista.
UPDATE tareas SET usuario_id = @destino WHERE usuario_id = 1 AND @destino IS NOT NULL;
UPDATE usuarios SET estado = 'inactivo' WHERE id = 1 AND @destino IS NOT NULL;

COMMIT;

-- Resultado: cuántas tareas tiene ahora tu cuenta (si dice NULL, revisa el correo).
SELECT @correo AS correo, @destino AS id_de_tu_cuenta,
       (SELECT COUNT(*) FROM tareas WHERE usuario_id = @destino) AS tareas_en_tu_cuenta,
       (SELECT estado FROM usuarios WHERE id = 1) AS usuario_de_prueba;
