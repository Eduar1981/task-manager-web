// demo-local.js — Probar la demo en este computador (iteración 9, paso 5).
//
//   npm run demo:local            demo de 2 horas en http://localhost:3001
//   npm run demo:local -- 6m      demo de 6 minutos: el aviso de los 5 minutos sale enseguida
//
// Arranca el mismo servidor de siempre (src/server.js), pero con estas variables FIJAS:
//   PORT=3001, DEMO_ACTIVA=true, REGISTRO_ABIERTO=false, DB_NAME=task_manager_test.
// Se escriben en process.env ANTES de cargar la app: process.loadEnvFile() (config/env.js) no
// pisa una variable que ya existe, así que el .env se lee para lo demás (usuario, contraseña,
// secretos) pero NO se modifica ni decide la base. Es lo mismo que hacen las pruebas.
//
// La demo borra cuentas (ADR-022) y el usuario de la base real no tiene permiso DELETE: por eso
// este comando solo trabaja con task_manager_test. Antes de abrir el puerto le pregunta a MariaDB
// a qué base quedó conectado (SELECT DATABASE()); si es otra, no arranca.

export const BASE_DEMO = "task_manager_test";

export const VARIABLES_DEMO = Object.freeze({
    PORT: "3001",
    NODE_ENV: "development",
    DEMO_ACTIVA: "true",
    REGISTRO_ABIERTO: "false",
    MANTENIMIENTO: "false",
    DB_NAME: BASE_DEMO,
});

/** Pone las variables de la demo local (pisa las que hubiera) y, si se pidió, la duración. */
export function prepararEntorno(entorno, duracion) {
    Object.assign(entorno, VARIABLES_DEMO);
    if (duracion) entorno.DEMO_DURACION = duracion;
    return entorno;
}

/**
 * ¿Se puede arrancar? `configurada` es env.db.database y `conectada` lo que responde MariaDB.
 * @returns {string|null} null si las dos son task_manager_test; si no, por qué no arranca
 */
export function revisarBaseDemo(configurada, conectada) {
    if (configurada !== BASE_DEMO) {
        return `La demo local solo usa la base ${BASE_DEMO}, y la configuración dice «${configurada}». No arranca.`;
    }
    if (conectada !== BASE_DEMO) {
        return `La demo local solo usa la base ${BASE_DEMO}, y MariaDB quedó conectado a «${conectada ?? "ninguna"}». No arranca.`;
    }
    return null;
}

async function arrancar() {
    const soloRevisar = process.argv.includes("--solo-revisar"); // lo usan las pruebas
    const duracion = process.argv.slice(2).find((a) => !a.startsWith("--"));
    prepararEntorno(process.env, duracion);

    // import() dinámico: un import normal se ejecutaría ANTES de prepararEntorno.
    const { env } = await import("../src/config/env.js");
    const { pool } = await import("../src/config/db.js");

    let conectada;
    try {
        const [[fila]] = await pool.query("SELECT DATABASE() AS base");
        conectada = fila.base;
    } catch (error) {
        console.error(`No me pude conectar a la base ${BASE_DEMO} (${error.code ?? error.message}). Revisa que MariaDB esté encendido. No arranca.`);
        await pool.end().catch(() => {});
        process.exit(1);
    }
    const problema = revisarBaseDemo(env.db.database, conectada);
    if (problema) {
        console.error(problema);
        await pool.end().catch(() => {});
        process.exit(1);
    }

    const minutos = Math.round(env.demo.segundos / 60);
    console.log(`Demo local: base ${conectada}, registro cerrado, cada demo dura ${minutos} minutos.`);
    if (soloRevisar) {
        await pool.end();
        return;
    }
    console.log("Abre http://localhost:3001/login.html y pulsa «Probar la demo». Para detenerlo: Ctrl + C.");
    await import("../src/server.js");
}

// Solo al ejecutarlo con node (npm run demo:local); al importarlo en una prueba no arranca nada.
if (import.meta.main) await arrancar();
