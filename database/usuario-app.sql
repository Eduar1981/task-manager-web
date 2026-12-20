-- usuario-app.sql — Bases de datos y usuario propio de la aplicación (etapa 6, solo en LOCAL).
--
-- NO edites este archivo con tu contraseña real (el repositorio es público). Haz una copia
-- que Git ignora (*.local.sql), cámbiale CAMBIA_ESTA_CLAVE, ejecútala UNA vez con root y bórrala:
--   cp database/usuario-app.sql database/usuario-app.local.sql
--   mariadb -u root -p < database/usuario-app.local.sql
--   rm database/usuario-app.local.sql
-- La misma contraseña va en DB_PASSWORD de tu archivo .env.
--
-- Mínimo privilegio (estándar de seguridad): la aplicación NO se conecta con root.
-- Su usuario solo puede leer, crear y modificar filas de SUS dos bases:
--   - Sin DELETE en task_manager: la eliminación es lógica (ADR-010), nunca borra filas.
--   - Sin CREATE, ALTER ni DROP: la estructura la crea un administrador con schema.sql.
-- Si algún día alguien encontrara una falla en la app, no podría borrar tablas ni
-- tocar las bases de otros proyectos.
--
-- En Hostinger la base y su usuario se crean desde el panel (hPanel → Bases de datos).

CREATE DATABASE IF NOT EXISTS task_manager
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Base separada para las pruebas automáticas: se vacía en cada prueba sin tocar tus datos.
CREATE DATABASE IF NOT EXISTS task_manager_test
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'task_manager'@'localhost' IDENTIFIED BY 'CAMBIA_ESTA_CLAVEs';

GRANT SELECT, INSERT, UPDATE ON task_manager.* TO 'task_manager'@'localhost';

-- En la base de pruebas también DELETE: cada prueba empieza vaciando las tablas.
GRANT SELECT, INSERT, UPDATE, DELETE ON task_manager_test.* TO 'task_manager'@'localhost';
