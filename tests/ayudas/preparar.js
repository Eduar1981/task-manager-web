// preparar.js — Lo que comparten todas las pruebas (etapa 8).
//
// Cada archivo *.test.js lo importa PRIMERO. Hace tres cosas:
//   1. Obliga a usar la base de pruebas task_manager_test, nunca la real.
//   2. Carga la app SIN abrir un puerto: supertest la llama directamente
//      (por eso app.js y server.js están separados, SDD §3).
//   3. Da atajos: limpiar la base, crear usuarios y entrar con sesión + token CSRF.
//
// En PHP sería el bootstrap.php de PHPUnit: el archivo que se carga antes de las pruebas.

// 1. Antes de cargar la app. env.js lee el .env con process.loadEnvFile(), que NO pisa
//    las variables que ya existen: así DB_NAME queda en la base de pruebas aunque el
//    .env diga task_manager. Por eso la app se importa después, con import() dinámico:
//    un import normal se ejecutaría antes que estas dos líneas.
process.env.DB_NAME = "task_manager_test";
process.env.NODE_ENV = "test";

const { default: app } = await import("../../src/app.js");
const { pool } = await import("../../src/config/db.js");
const { env } = await import("../../src/config/env.js");
const usuarios = await import("../../src/models/usuario.model.js");
const { default: request } = await import("supertest");
const { default: bcrypt } = await import("bcrypt");

export { app, pool, env, request };
export const API = "/api/v1";

/**
 * Deja la base de pruebas vacía (menos el usuario de prueba id 1 de schema.sql).
 * Antes de borrar comprueba a qué base está conectada: si no es la de pruebas, se detiene.
 */
export async function limpiarBase() {
    const [[{ base }]] = await pool.query("SELECT DATABASE() AS base");
    if (base !== "task_manager_test") {
        throw new Error(`Las pruebas solo borran en task_manager_test, y la conexión es a «${base}».`);
    }
    await pool.query("DELETE FROM log_accesos");
    // Las sesiones van ANTES que las tareas: sus llaves foráneas son ON DELETE RESTRICT,
    // así que la base no deja borrar una tarea (ni un usuario) que todavía tiene tiempos.
    await pool.query("DELETE FROM sesiones_pomodoro");
    await pool.query("DELETE FROM tareas");
    await pool.query("DELETE FROM usuarios WHERE id <> 1");
}

let contador = 0;

/**
 * Crea un usuario directo en la base, sin pasar por POST /auth/registro.
 * Así las pruebas no gastan el límite de 5 registros por hora (que tiene su propia prueba).
 * El hash usa costo 4 (rápido); el costo real, 12, se comprueba en auth.test.js.
 */
export async function crearUsuario({ nombre = "Usuario Prueba", correo, password = "clave de prueba 1" } = {}) {
    contador += 1;
    const correoFinal = correo ?? `usuario${contador}.${process.pid}@prueba.com`;
    const passwordHash = await bcrypt.hash(password, 4);
    const creado = await usuarios.crear({ nombre, correo: correoFinal, passwordHash });
    return { ...creado, correo: correoFinal, password };
}

/** Valor de una cookie que llegó en Set-Cookie, o undefined. */
export function leerCookie(respuesta, nombre) {
    const linea = (respuesta.headers["set-cookie"] ?? []).find((c) => c.startsWith(`${nombre}=`));
    return linea?.split(";")[0].slice(nombre.length + 1);
}

/** La línea Set-Cookie completa de una cookie (para revisar HttpOnly, SameSite…). */
export function lineaCookie(respuesta, nombre) {
    return (respuesta.headers["set-cookie"] ?? []).find((c) => c.startsWith(`${nombre}=`));
}

/**
 * Inicia sesión como lo haría el navegador y devuelve un "cliente" que:
 *   - guarda las cookies entre peticiones (request.agent, como el navegador), y
 *   - pone la cabecera X-CSRF-Token en POST, PATCH y DELETE (como api.js).
 */
export async function entrar(correo, password) {
    const agente = request.agent(app);
    const respuesta = await agente.post(`${API}/auth/login`).send({ correo, password });
    if (respuesta.status !== 200) {
        throw new Error(`No se pudo entrar como ${correo}: ${respuesta.status} ${respuesta.body.mensaje}`);
    }
    const csrf = leerCookie(respuesta, "csrf_token");
    const conCuerpo = (peticion, datos) => (datos === undefined ? peticion : peticion.send(datos));
    return {
        agente,
        csrf,
        respuesta,
        get: (ruta) => agente.get(API + ruta),
        post: (ruta, datos) => conCuerpo(agente.post(API + ruta).set("X-CSRF-Token", csrf), datos),
        patch: (ruta, datos) => conCuerpo(agente.patch(API + ruta).set("X-CSRF-Token", csrf), datos),
        delete: (ruta) => agente.delete(API + ruta).set("X-CSRF-Token", csrf),
    };
}

/** Usuario nuevo con la sesión ya iniciada: { usuario, get, post, patch, delete, … }. */
export async function usuarioConSesion(datos) {
    const usuario = await crearUsuario(datos);
    return { usuario, ...(await entrar(usuario.correo, usuario.password)) };
}
