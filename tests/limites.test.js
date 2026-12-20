// limites.test.js — Límite de intentos (RNF-06, decidido por Eduar el 2026-12-19).
//
// Va en un archivo aparte a propósito: el contador de express-rate-limit vive en la memoria
// del proceso, y node --test corre cada archivo en un proceso nuevo. Así este archivo empieza
// con el contador en cero y no le gasta intentos a las demás pruebas.
import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { app, pool, request, API, limpiarBase, crearUsuario } from "./ayudas/preparar.js";

const http = () => request(app);
const login = (correo, password) => http().post(`${API}/auth/login`).send({ correo, password });
const registrar = (datos) => http().post(`${API}/auth/registro`).send(datos);

before(limpiarBase);
after(() => pool.end());

describe("Login: 5 intentos fallidos cada 15 minutos por IP + correo", () => {
    let carla, ana;
    before(async () => {
        carla = await crearUsuario({ correo: "carla.limite@correo.com" });
        ana = await crearUsuario({ correo: "ana.limite@correo.com" });
    });

    it("los 5 primeros intentos fallidos responden 401", async () => {
        for (let i = 1; i <= 5; i++) assert.equal((await login(carla.correo, `mal ${i}`)).status, 401, `intento ${i}`);
    });

    it("el 6.º (mismo correo con otras mayúsculas) → 429 con Retry-After y cabeceras RateLimit", async () => {
        const r = await login(" CARLA.LIMITE@correo.com", "mal 6");
        assert.equal(r.status, 429);
        assert.equal(r.body.mensaje, "Demasiados intentos. Espera 15 minutos e intenta de nuevo.");
        const espera = Number(r.headers["retry-after"]);
        assert.ok(espera > 890 && espera <= 900, `Retry-After: ${espera}`);
        assert.ok(r.headers["ratelimit-policy"] && r.headers.ratelimit);
    });

    it("bloqueado, ni con la contraseña correcta entra", async () => {
        assert.equal((await login(carla.correo, carla.password)).status, 429);
    });

    it("el bloqueo se registra UNA vez en log_accesos (cuenta_bloqueada)", async () => {
        const [filas] = await pool.query("SELECT usuario_intentado FROM log_accesos WHERE evento = 'cuenta_bloqueada'");
        assert.deepEqual(filas.map((f) => f.usuario_intentado), [carla.correo]);
    });

    it("otro correo desde la misma IP no está bloqueado", async () => {
        assert.equal((await login(ana.correo, "mal")).status, 401);
    });

    it("los logins correctos no cuentan: 7 seguidos entran", async () => {
        for (let i = 0; i < 7; i++) assert.equal((await login(ana.correo, ana.password)).status, 200, `login ${i + 1}`);
    });
});

describe("Registro: 5 cuentas creadas por hora por IP", () => {
    const cuenta = (n) => ({ nombre: "Persona Prueba", correo: `cuenta${n}.limite@correo.com`, password: "clave de prueba 1" });

    it("los registros con errores no gastan intentos", async () => {
        for (let i = 0; i < 6; i++) assert.equal((await registrar({ nombre: "X", correo: "malo", password: "1" })).status, 400);
    });

    it("las 5 primeras cuentas se crean", async () => {
        for (let n = 1; n <= 5; n++) assert.equal((await registrar(cuenta(n))).status, 201, `cuenta ${n}`);
    });

    it("la 6.ª en la misma hora → 429 «Espera 60 minutos…»", async () => {
        const r = await registrar(cuenta(6));
        assert.equal(r.status, 429);
        assert.match(r.body.mensaje, /60 minutos/);
    });
});
