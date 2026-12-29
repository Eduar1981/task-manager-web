// registro-cerrado.test.js — Registro cerrado por variable (RF-53, ADR-023).
//
// Como mantenimiento.test.js: la app tiene que arrancar YA con REGISTRO_ABIERTO=false, por eso
// se pone antes de importar preparar.js. node --test corre cada archivo en su propio proceso.
import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { tmpdir } from "node:os";
import { randomBytes } from "node:crypto";

process.env.REGISTRO_ABIERTO = "false";
const { app, pool, request, API, limpiarBase, crearUsuario } = await import("./ayudas/preparar.js");

const CERRADO = "El registro de cuentas está cerrado en esta versión.";
const http = () => request(app);
const registro = (correo) => http().post(`${API}/auth/registro`).send({ nombre: "Ana María", correo, password: "clave segura 1" });

before(limpiarBase);
after(() => pool.end());

describe("Con REGISTRO_ABIERTO=false", () => {
    it("POST /auth/registro → 403 con el mensaje, y la cuenta no se crea", async () => {
        const r = await registro("cerrado@correo.com");
        assert.equal(r.status, 403);
        assert.equal(r.body.ok, false);
        assert.equal(r.body.mensaje, CERRADO);
        const [[{ total }]] = await pool.query("SELECT COUNT(*) AS total FROM usuarios WHERE correo = ?", ["cerrado@correo.com"]);
        assert.equal(total, 0);
    });

    it("responde 403 antes de validar: un cuerpo inválido no da 400 con errores por campo", async () => {
        const r = await http().post(`${API}/auth/registro`).send({});
        assert.equal(r.status, 403);
        assert.equal(r.body.errores ?? null, null);
    });

    it("no gasta el límite de registros: el sexto intento sigue siendo 403, no 429", async () => {
        for (let i = 1; i <= 6; i++) {
            assert.equal((await registro(`intento${i}@correo.com`)).status, 403, `intento ${i}`);
        }
    });

    it("GET /configuracion → registro_abierto: false, sin sesión y sin datos internos", async () => {
        const r = await http().get(`${API}/configuracion`);
        assert.equal(r.status, 200);
        assert.deepEqual(r.body.datos, { registro_abierto: false, demo_activa: false, demo_duracion_segundos: null });
    });

    it("POST /configuracion → 405 (solo GET)", async () => {
        assert.equal((await http().post(`${API}/configuracion`).send({})).status, 405);
    });

    it("las cuentas que ya existen siguen entrando", async () => {
        const usuario = await crearUsuario();
        const r = await http().post(`${API}/auth/login`).send({ correo: usuario.correo, password: usuario.password });
        assert.equal(r.status, 200);
    });

    it("las pantallas siguen entregándose: registro.html explica el cierre y login.html oculta «Regístrate»", async () => {
        const paginaRegistro = await http().get("/registro.html");
        assert.equal(paginaRegistro.status, 200);
        assert.match(paginaRegistro.text, /Registro cerrado/);
        assert.match(paginaRegistro.text, /x-show="registroAbierto"/, "el formulario espera a saber si está abierto");
        const paginaLogin = await http().get("/login.html");
        assert.match(paginaLogin.text, /x-show="registroAbierto"[^>]*>¿No tienes cuenta\?/);
    });
});

// ---------- Valor por defecto según el entorno ----------
// env.js se carga en un proceso aparte, en una carpeta sin .env (tmpdir): así ni el .env de
// quien corre las pruebas ni las variables de este proceso cambian el resultado.

const ENV_JS = new URL("../src/config/env.js", import.meta.url).href;
const secreto = () => randomBytes(48).toString("base64url");

/** Arranca env.js con estas variables y devuelve { codigo, salida, errores }. */
function cargarEnv(variables) {
    const base = { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, DB_USER: "task_manager", DB_NAME: "task_manager_test", JWT_SECRET: secreto(), CSRF_SECRET: secreto() };
    const codigo = `const { env } = await import(${JSON.stringify(ENV_JS)}); console.log(env.registroAbierto);`;
    return new Promise((resolver) => {
        execFile(process.execPath, ["--input-type=module", "-e", codigo], { cwd: tmpdir(), env: { ...base, ...variables } }, (error, salida, errores) => {
            resolver({ codigo: error?.code ?? 0, salida: salida.trim(), errores });
        });
    });
}

describe("REGISTRO_ABIERTO sin definir", () => {
    it("en producción queda cerrado (el lado seguro si se olvida en Hostinger)", async () => {
        assert.equal((await cargarEnv({ NODE_ENV: "production" })).salida, "false");
    });

    it("en desarrollo y en pruebas queda abierto", async () => {
        assert.equal((await cargarEnv({ NODE_ENV: "development" })).salida, "true");
        assert.equal((await cargarEnv({ NODE_ENV: "test" })).salida, "true");
    });

    it("en producción se puede abrir a propósito con REGISTRO_ABIERTO=true", async () => {
        assert.equal((await cargarEnv({ NODE_ENV: "production", REGISTRO_ABIERTO: "true" })).salida, "true");
    });

    it("un valor inválido detiene el arranque y dice qué corregir", async () => {
        const r = await cargarEnv({ NODE_ENV: "production", REGISTRO_ABIERTO: "si" });
        assert.equal(r.codigo, 1);
        assert.match(r.errores, /REGISTRO_ABIERTO="si" no es válido\. Usa true o false\./);
    });
});
