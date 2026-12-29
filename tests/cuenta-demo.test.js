// cuenta-demo.test.js — La cuenta demo en el MODELO y en la sesión (iteración 9, paso 2).
// El endpoint POST /auth/demo y sus límites tienen su propio archivo (demo.test.js).
import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { randomBytes } from "node:crypto";
import { tmpdir } from "node:os";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { app, pool, env, request, API, limpiarBase, crearUsuario, usuarioConSesion, leerCookie } from "./ayudas/preparar.js";
import * as Usuario from "../src/models/usuario.model.js";
import { correoDemo, NOMBRE_DEMO } from "../src/config/demo.js";

const http = () => request(app);
after(() => pool.end());
before(() => limpiarBase());

const TAREAS = [
    { titulo: "Tarea uno", prioridad: "alta", inicioEnDias: -1, finEnDias: 2, descripcion: "Con descripción",
        pomodoros: [{ haceDias: 2, hora: "09:00:00" }, { haceDias: 1, hora: "10:30:00" }] },
    { titulo: "Tarea completada", prioridad: "media", inicioEnDias: -3, finEnDias: null, completadaHaceDias: 1 },
];
const crearDemo = (datos = {}) => Usuario.crearDemo({
    nombre: NOMBRE_DEMO, correo: correoDemo(), passwordHash: "$2b$04$hash.que.nadie.usa.para.entrar.....", segundos: 7200, tareas: TAREAS, ...datos,
});
/** Una sesión firmada para un uuid, como la que pone iniciarSesion() (sin pasar por el login). */
const cookieDe = (uuid) => `token=${jwt.sign({ sub: uuid }, env.sesion.secreto, { algorithm: "HS256", expiresIn: 3600 })}`;
const ultimaEntradaLog = async () => (await pool.query("SELECT evento, detalle, usuario_id FROM log_accesos ORDER BY id DESC LIMIT 1"))[0][0];

describe("Variables DEMO_* (config/env.js)", () => {
    const ENV_JS = new URL("../src/config/env.js", import.meta.url).href;
    const secreto = () => randomBytes(48).toString("base64url");
    const cargarEnv = (variables) => new Promise((resolver) => {
        const base = { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, DB_USER: "task_manager", DB_NAME: "task_manager_test", JWT_SECRET: secreto(), CSRF_SECRET: secreto() };
        const codigo = `const { env } = await import(${JSON.stringify(ENV_JS)}); console.log(JSON.stringify(env.demo));`;
        execFile(process.execPath, ["--input-type=module", "-e", codigo], { cwd: tmpdir(), env: { ...base, ...variables } },
            (error, salida, errores) => resolver({ codigo: error?.code ?? 0, demo: salida.trim() ? JSON.parse(salida) : null, errores }));
    });

    it("sin variables: apagada, 2 h, 50 vigentes y 5 por IP, en todos los entornos", async () => {
        for (const NODE_ENV of ["development", "test", "production"]) {
            const { demo } = await cargarEnv({ NODE_ENV });
            assert.deepEqual(demo, { activa: false, segundos: 7200, maximoActivas: 50, porIp: 5 }, NODE_ENV);
        }
    });

    it("con valores propios", async () => {
        const { demo } = await cargarEnv({ DEMO_ACTIVA: "TRUE", DEMO_DURACION: "30m", DEMO_MAXIMO_ACTIVAS: "10", DEMO_POR_IP: "3" });
        assert.deepEqual(demo, { activa: true, segundos: 1800, maximoActivas: 10, porIp: 3 });
    });

    it("un valor inválido detiene el arranque y dice qué corregir", async () => {
        const casos = [
            [{ DEMO_ACTIVA: "si" }, /DEMO_ACTIVA="si" no es válido/],
            [{ DEMO_DURACION: "2 horas" }, /DEMO_DURACION="2 horas" no es válido.*entre 5 minutos y 24 horas/],
            [{ DEMO_DURACION: "2m" }, /DEMO_DURACION="2m"/],
            [{ DEMO_DURACION: "2d" }, /DEMO_DURACION="2d"/],
            [{ DEMO_MAXIMO_ACTIVAS: "0" }, /DEMO_MAXIMO_ACTIVAS="0" no es válido. Debe ser un número entero entre 1 y 1000/],
            [{ DEMO_POR_IP: "2.5" }, /DEMO_POR_IP="2.5"/],
        ];
        for (const [variables, mensaje] of casos) {
            const r = await cargarEnv(variables);
            assert.equal(r.codigo, 1, JSON.stringify(variables));
            assert.match(r.errores, mensaje);
        }
    });
});

describe("Crear la cuenta demo (usuario.crearDemo)", () => {
    it("crea la cuenta marcada como demo, con vencimiento, sus tareas y sus pomodoros", async () => {
        const demo = await crearDemo();
        assert.equal(demo.nombre, "Visitante");
        assert.match(demo.correo, /^demo-[0-9a-f]{16}@demo\.invalid$/);
        assert.equal(demo.es_demo, 1);
        assert.equal(demo.demo_vencida, 0);
        const [[f]] = await pool.query(
            "SELECT TIMESTAMPDIFF(SECOND, NOW(), vence_en) AS faltan, password_hash FROM usuarios WHERE id = ?", [demo.id]);
        assert.ok(f.faltan > 7190 && f.faltan <= 7200, `vence en ${f.faltan} s`);
        const [tareas] = await pool.query(
            `SELECT titulo, prioridad, descripcion, DATEDIFF(fecha_inicio, CURDATE()) AS inicio, DATEDIFF(fecha_fin_estimada, CURDATE()) AS fin,
                    completada, DATEDIFF(CURDATE(), DATE(completada_en)) AS completada_hace
             FROM tareas WHERE usuario_id = ? ORDER BY id`, [demo.id]);
        assert.deepEqual(tareas.map((t) => ({ ...t })), [
            { titulo: "Tarea uno", prioridad: "alta", descripcion: "Con descripción", inicio: -1, fin: 2, completada: 0, completada_hace: null },
            { titulo: "Tarea completada", prioridad: "media", descripcion: null, inicio: -3, fin: null, completada: 1, completada_hace: 1 },
        ]);
        const [sesiones] = await pool.query(
            `SELECT DATEDIFF(CURDATE(), DATE(inicio)) AS hace, TIME(inicio) AS hora, duracion_segundos, resultado
             FROM sesiones_pomodoro WHERE usuario_id = ? ORDER BY inicio`, [demo.id]);
        assert.deepEqual(sesiones.map((s) => ({ ...s })), [
            { hace: 2, hora: "09:00:00", duracion_segundos: 1500, resultado: "completado" },
            { hace: 1, hora: "10:30:00", duracion_segundos: 1500, resultado: "completado" },
        ]);
    });

    it("es una sola transacción: si falla una tarea de ejemplo, no queda la cuenta ni nada suyo", async () => {
        const correo = correoDemo();
        await assert.rejects(crearDemo({ correo, tareas: [TAREAS[0], { titulo: "Mala", prioridad: "urgente", inicioEnDias: 0 }] }));
        const [[{ n }]] = await pool.query("SELECT COUNT(*) AS n FROM usuarios WHERE correo = ?", [correo]);
        assert.equal(Number(n), 0);
        const [[{ t }]] = await pool.query("SELECT COUNT(*) AS t FROM tareas WHERE titulo = 'Tarea uno' AND usuario_id NOT IN (SELECT id FROM usuarios)");
        assert.equal(Number(t), 0);
    });

    it("una cuenta real se guarda con es_demo = 0 y sin vencimiento", async () => {
        const real = await crearUsuario();
        const [[f]] = await pool.query("SELECT es_demo, vence_en FROM usuarios WHERE id = ?", [real.id]);
        assert.deepEqual({ ...f }, { es_demo: 0, vence_en: null });
    });

    it("contarDemosVigentes cuenta solo las demos que no han vencido", async () => {
        await limpiarBase();
        await crearDemo(); await crearDemo();
        const vencida = await crearDemo();
        await pool.query("UPDATE usuarios SET vence_en = NOW() - INTERVAL 1 SECOND WHERE id = ?", [vencida.id]);
        await crearUsuario();
        assert.equal(await Usuario.contarDemosVigentes(), 2);
    });
});

describe("Sesión de una cuenta demo", () => {
    it("vigente: GET /auth/me → 200 con es_demo: true y vence_en en hora de Colombia", async () => {
        const demo = await crearDemo();
        const r = await http().get(`${API}/auth/me`).set("Cookie", cookieDe(demo.uuid));
        assert.equal(r.status, 200);
        assert.equal(r.body.datos.id, demo.uuid);
        assert.equal(r.body.datos.es_demo, true);
        assert.match(r.body.datos.vence_en, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}-05:00$/);
    });

    it("vencida: 401 «La demo terminó…», borra la cookie y lo registra, aunque el JWT siga vigente", async () => {
        const demo = await crearDemo();
        await pool.query("UPDATE usuarios SET vence_en = NOW() - INTERVAL 1 SECOND WHERE id = ?", [demo.id]);
        for (const ruta of ["/auth/me", "/tareas", "/pomodoros/activo"]) {
            const r = await http().get(API + ruta).set("Cookie", cookieDe(demo.uuid));
            assert.equal(r.status, 401, ruta);
            assert.equal(r.body.mensaje, "La demo terminó. Puedes empezar otra desde la página de inicio.");
            assert.equal(leerCookie(r, "token"), "", "la cookie se borra");
        }
        assert.deepEqual({ ...(await ultimaEntradaLog()) }, { evento: "sesion_expirada", detalle: "demo vencida", usuario_id: demo.id });
    });

    it("el login con contraseña nunca entra a una demo, aunque se supiera su contraseña", async () => {
        const correo = correoDemo();
        await crearDemo({ correo, passwordHash: await bcrypt.hash("clave conocida 1", 4) });
        const r = await http().post(`${API}/auth/login`).send({ correo, password: "clave conocida 1" });
        assert.equal(r.status, 401);
        assert.equal(r.body.mensaje, "Correo o contraseña incorrectos. Revisa los datos e intenta de nuevo.");
        assert.equal(leerCookie(r, "token"), undefined);
    });

    it("una cuenta real: GET /auth/me trae es_demo: false y vence_en: null", async () => {
        const ana = await usuarioConSesion();
        const r = await ana.get("/auth/me");
        assert.equal(r.body.datos.es_demo, false);
        assert.equal(r.body.datos.vence_en, null);
    });
});

describe("El registro rechaza el dominio de la demo", () => {
    it("@demo.invalid, en mayúsculas o minúsculas → 400 en «correo», y no crea la cuenta", async () => {
        for (const correo of ["alguien@demo.invalid", "demo-0123456789abcdef@DEMO.INVALID"]) {
            const r = await http().post(`${API}/auth/registro`).send({ nombre: "Ana María", correo, password: "clave segura 1" });
            assert.equal(r.status, 400, correo);
            assert.equal(r.body.errores.correo, "Ese correo está reservado para la demo. Usa tu propio correo.");
            const [[{ n }]] = await pool.query("SELECT COUNT(*) AS n FROM usuarios WHERE correo = ?", [correo.toLowerCase()]);
            assert.equal(Number(n), 0);
        }
    });

    it("otros dominios parecidos sí se aceptan", async () => {
        const r = await http().post(`${API}/auth/registro`).send({ nombre: "Ana María", correo: "ana@demo.invalid.com.co", password: "clave segura 1" });
        assert.equal(r.status, 201);
    });
});
