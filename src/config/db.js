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
//
// innodb_snapshot_isolation = ON (aprobado el 2026-12-28, SDD §4.6): MariaDB 12.3 de Hostinger
// la trae en ON y la local 10.11 en OFF. Se fija en cada conexión para que las dos bases se
// comporten igual y un error 1020 nuevo aparezca primero en las pruebas, no en producción.
// Con ON, si una transacción LEYÓ (SELECT normal) y después bloquea o cambia una fila que otra
// transacción cambió mientras tanto, MariaDB responde 1020 en vez de pisar el cambio. Por eso,
// dentro de una transacción, primero se bloquea (FOR UPDATE) y después se lee.
// Es SESSION, nunca GLOBAL: no cambia la base para otros programas. Si la variable no existe
// (MySQL o MariaDB anterior a 10.11.8), el error se ignora aquí y revisarCompatibilidad() lo
// explica al arrancar.
pool.pool.on("connection", (conexion) => {
    conexion.query(`SET time_zone = '${ZONA_COLOMBIA}'`);
    conexion.query("SET SESSION innodb_snapshot_isolation = ON", () => {});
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

// ---------- Compatibilidad (SDD §4.6) ----------

// La app exige MariaDB 10.11.8 o superior: desde ahí existe innodb_snapshot_isolation como
// variable de sesión. No funciona con MySQL: no tiene esa variable, y las migraciones usan
// IF NOT EXISTS / IF EXISTS en ALTER TABLE, que son de MariaDB.
export const VERSION_MINIMA = "10.11.8";
const EXIGE = `La app exige MariaDB ${VERSION_MINIMA} o superior y no funciona con MySQL.`;

/**
 * ¿Sirve esta versión? Función pura, para poder probarla con versiones que no hay en el equipo.
 * @param {string} version lo que devuelve SELECT VERSION(), por ejemplo "10.11.19-MariaDB"
 * @returns {string|null} qué pasa, o null si sirve
 */
export function problemaDeVersion(version) {
    if (!/mariadb/i.test(version)) return `La base es MySQL ${version}. ${EXIGE}`;
    const partes = (version.match(/^(\d+)\.(\d+)\.(\d+)/) ?? []).slice(1).map(Number);
    const minima = VERSION_MINIMA.split(".").map(Number);
    for (let i = 0; i < 3; i++) {
        if ((partes[i] ?? 0) > minima[i]) return null;
        if ((partes[i] ?? 0) < minima[i]) {
            return `La base es MariaDB ${partes.join(".") || version}. ${EXIGE} Antes de esa versión no existe innodb_snapshot_isolation.`;
        }
    }
    return null;
}

/**
 * Revisa al arrancar que la base sea compatible y que la conexión haya quedado con
 * innodb_snapshot_isolation = ON. server.js detiene el servidor si no lo es.
 * @param {(sql: string) => Promise<any>} [consultar] en las pruebas se cambia por una base simulada
 * @returns {Promise<string|null>} null si todo está bien, o qué pasa y qué hacer
 */
export async function revisarCompatibilidad(consultar = (sql) => pool.query(sql)) {
    const [[{ version }]] = await consultar("SELECT VERSION() AS version");
    const problema = problemaDeVersion(version);
    if (problema) return problema;
    try {
        const [[{ valor }]] = await consultar("SELECT @@session.innodb_snapshot_isolation AS valor");
        if (Number(valor) !== 1) {
            return `La conexión quedó con innodb_snapshot_isolation = ${valor}, no ON. Revisa que el usuario "${env.db.user}" pueda fijar variables de sesión.`;
        }
    } catch (error) {
        if (error.code === "ER_UNKNOWN_SYSTEM_VARIABLE") {
            return `La base (${version}) no tiene la variable innodb_snapshot_isolation. ${EXIGE}`;
        }
        throw error;
    }
    return null;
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
