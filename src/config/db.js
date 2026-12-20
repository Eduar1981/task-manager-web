// db.js — Conexión a MySQL/MariaDB con un POOL de conexiones (etapa 6, SDD §4).
//
// ¿Qué es un pool? Un grupo de conexiones abiertas que se reutilizan.
// En PHP cada petición abre su conexión (new PDO) y la cierra al terminar,
// porque el script muere. En Node el servidor NO muere entre peticiones:
// abrir una conexión por petición sería lento, y una sola conexión para todos
// haría que las peticiones se esperen unas a otras. El pool presta una conexión
// libre a cada consulta y la recibe de vuelta al terminar.
//
// Solo los modelos importan este archivo (regla MVC: únicos que tocan los datos).

import mysql from "mysql2/promise";
import { env } from "./env.js";

// Zona horaria del proyecto: Colombia, UTC-5 sin horario de verano (SDD §4.3).
const ZONA_COLOMBIA = "-05:00";

export const pool = mysql.createPool({
    ...env.db,
    // utf8mb4 guarda tildes, ñ y emojis; unicode_ci compara sin mayúsculas ni
    // tildes, así "tóner" encuentra "Toner" en un LIKE (RF-25).
    charset: "utf8mb4_unicode_ci",
    // Hasta 10 consultas al mismo tiempo; las demás esperan su turno en fila.
    connectionLimit: 10,
    waitForConnections: true,
    // Los DATE (fecha_inicio, fecha_fin_estimada) llegan como texto "2026-12-19",
    // igual que los envía el cliente. Si fueran Date de JavaScript, la medianoche
    // en UTC podría mostrarse como el día anterior.
    dateStrings: ["DATE"],
    // Los DATETIME (creado_en…) se leen y escriben como hora de Colombia.
    timezone: ZONA_COLOMBIA,
    // Si la base no responde en 5 s, se avisa en vez de esperar para siempre.
    connectTimeout: 5000,
});

// NOW() y CURRENT_TIMESTAMP usan la zona de la SESIÓN de MySQL, no la de mysql2.
// Cada conexión nueva del pool se pone en hora de Colombia antes de usarse.
// (pool.pool es el pool interno "de callbacks"; su conexión aún no tiene promesas).
pool.pool.on("connection", (conexion) => {
    conexion.query(`SET time_zone = '${ZONA_COLOMBIA}'`);
});

// Qué corregir según el código del error (para quien arranca el servidor, no para el cliente).
const SOLUCIONES = {
    ECONNREFUSED: () => `MariaDB/MySQL no responde en ${env.db.host}:${env.db.port}. ¿Está encendido el servicio?`,
    ETIMEDOUT: () => `MariaDB/MySQL no respondió a tiempo en ${env.db.host}:${env.db.port}. Revisa DB_HOST y DB_PORT.`,
    ENOTFOUND: () => `No existe el servidor DB_HOST="${env.db.host}". Revisa el nombre.`,
    ER_ACCESS_DENIED_ERROR: () => `Usuario o contraseña incorrectos para "${env.db.user}". Revisa DB_USER y DB_PASSWORD en .env.`,
    ER_BAD_DB_ERROR: () => `La base "${env.db.database}" no existe. Créala con database/usuario-app.sql (ver README).`,
    ER_DBACCESS_DENIED_ERROR: () => `El usuario "${env.db.user}" no tiene permisos sobre "${env.db.database}". Revisa los GRANT de database/usuario-app.sql.`,
    ER_TABLEACCESS_DENIED_ERROR: () => `El usuario "${env.db.user}" no tiene permisos sobre las tablas de "${env.db.database}". Revisa los GRANT de database/usuario-app.sql.`,
    ER_NO_SUCH_TABLE: () => `Faltan las tablas en "${env.db.database}". Ejecuta database/schema.sql (ver README).`,
};

/**
 * Revisa al arrancar que la base responda y tenga las tablas. No detiene el
 * servidor: si MariaDB se enciende después, el pool se conecta solo.
 * @returns {Promise<string|null>} null si todo está bien, o qué corregir
 */
export async function revisarBase() {
    try {
        await pool.query("SELECT 1 FROM tareas LIMIT 1");
        return null;
    } catch (error) {
        return SOLUCIONES[error.code]?.() ?? `No se pudo usar la base de datos (${error.code ?? "error desconocido"}).`;
    }
}

/**
 * ¿La base de datos responde? Para /salud.
 * @returns {Promise<boolean>}
 */
export async function baseDisponible() {
    try {
        await pool.query("SELECT 1");
        return true;
    } catch {
        return false;
    }
}
