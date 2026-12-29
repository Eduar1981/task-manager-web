// demo.test.js — POST /api/v1/auth/demo con la demo encendida (iteración 9, paso 3).
//
// Como registro-cerrado.test.js: las variables van ANTES de importar preparar.js, porque env.js
// las lee al cargar. DEMO_POR_IP alto para que el límite en memoria no estorbe aquí: ese límite
// (5 por defecto) tiene su propio archivo, demo-limites.test.js.
import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";

process.env.DEMO_ACTIVA = "true";
process.env.DEMO_POR_IP = "100";
const { app, pool, env, request, API, limpiarBase, usuarioConSesion, leerCookie, lineaCookie } = await import("./ayudas/preparar.js");
const { MAXIMO_TAREAS_DEMO, TAREAS_DE_EJEMPLO } = await import("../src/config/demo.js");

const pedirDemo = (agente = request(app)) => agente.post(`${API}/auth/demo`).set("Content-Type", "application/json").send({});
const contar = async (sql, params = []) => Number((await pool.query(sql, params))[0][0].n);
const demos = () => contar("SELECT COUNT(*) AS n FROM usuarios WHERE es_demo = 1");

/** Un agente (guarda cookies, como el navegador) ya dentro de una demo nueva. */
async function entrarADemo() {
    const agente = request.agent(app);
    const r = await pedirDemo(agente);
    assert.equal(r.status, 201, r.body.mensaje);
    const csrf = leerCookie(r, "csrf_token");
    return { agente, r, csrf, post: (ruta, datos) => agente.post(API + ruta).set("X-CSRF-Token", csrf).send(datos) };
}

/** Inserta cuentas demo directo en la base (vigentes o vencidas), para probar el máximo. */
async function insertarDemos(cuantas, { vencidas = false } = {}) {
    const filas = Array.from({ length: cuantas }, () => [randomUUID(), "Visitante", `demo-${randomUUID().slice(0, 16)}@demo.invalid`, "x", 1]);
    const vence = vencidas ? "NOW() - INTERVAL 1 MINUTE" : "NOW() + INTERVAL 1 HOUR";
    for (const f of filas) {
        await pool.query(`INSERT INTO usuarios (uuid, nombre, correo, password_hash, es_demo, vence_en) VALUES (?, ?, ?, ?, ?, ${vence})`, f);
    }
}

beforeEach(limpiarBase);
after(() => pool.end());

describe("POST /auth/demo crea una cuenta demo con datos de ejemplo", () => {
    it("201: Visitante, correo @demo.invalid, es_demo y vence_en; nunca el id interno ni el hash", async () => {
        const { r } = await entrarADemo();
        assert.equal(r.body.ok, true);
        assert.equal(r.body.mensaje, "Demo lista.");
        const d = r.body.datos;
        assert.deepEqual(Object.keys(d).sort(), ["correo", "es_demo", "id", "nombre", "vence_en"]);
        assert.equal(d.nombre, "Visitante");
        assert.match(d.correo, /^demo-[0-9a-f]{16}@demo\.invalid$/);
        assert.equal(d.es_demo, true);
        assert.match(d.vence_en, /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/);
        const [[fila]] = await pool.query(
            "SELECT es_demo, TIMESTAMPDIFF(SECOND, NOW(), vence_en) AS faltan FROM usuarios WHERE uuid = ?", [d.id]);
        assert.equal(fila.es_demo, 1);
        assert.ok(fila.faltan > env.demo.segundos - 30 && fila.faltan <= env.demo.segundos, `faltan ${fila.faltan} s`);
    });

    it("la cookie de sesión y la del CSRF duran lo mismo que la demo (DEMO_DURACION, 2 h)", async () => {
        const { r } = await entrarADemo();
        for (const nombre of ["token", "csrf_token"]) {
            assert.match(lineaCookie(r, nombre), new RegExp(`Max-Age=${env.demo.segundos}(;|$)`), nombre);
        }
        assert.match(lineaCookie(r, "token"), /HttpOnly/);
        const { exp, iat } = jwt.decode(leerCookie(r, "token"));
        assert.equal(exp - iat, env.demo.segundos);
    });

    it("deja 8 tareas y 5 pomodoros de 25 min en días anteriores, con «Revisar el presupuesto del mes»", async () => {
        const { r } = await entrarADemo();
        const [[{ id }]] = await pool.query("SELECT id FROM usuarios WHERE uuid = ?", [r.body.datos.id]);
        const [tareas] = await pool.query(
            "SELECT titulo, prioridad, completada, fecha_fin_estimada, estado, fecha_fin_estimada < CURDATE() AS vencida FROM tareas WHERE usuario_id = ? ORDER BY id", [id]);
        assert.equal(tareas.length, TAREAS_DE_EJEMPLO.length);
        assert.equal(tareas.length, 8);
        assert.ok(tareas.every((t) => t.estado === "activo"));
        assert.deepEqual(tareas.map((t) => t.titulo), TAREAS_DE_EJEMPLO.map((t) => t.titulo));
        const presupuesto = tareas.find((t) => t.titulo === "Revisar el presupuesto del mes");
        assert.ok(presupuesto, "falta la tarea del presupuesto del mes");
        assert.equal(presupuesto.vencida, 1);
        assert.equal(presupuesto.completada, 0);
        assert.equal(tareas.filter((t) => t.completada === 1).length, 2);
        assert.equal(tareas.filter((t) => t.fecha_fin_estimada === null).length, 1);
        assert.deepEqual(new Set(tareas.map((t) => t.prioridad)), new Set(["alta", "media", "baja"]));

        const [sesiones] = await pool.query(
            `SELECT s.resultado, s.duracion_segundos AS real_s, DATE(s.inicio) < CURDATE() AS antes
             FROM sesiones_pomodoro s JOIN tareas t ON t.id = s.tarea_id WHERE t.usuario_id = ?`, [id]);
        assert.equal(sesiones.length, 5);
        assert.ok(sesiones.every((s) => s.resultado === "completado" && s.real_s === 1500 && s.antes === 1));
    });

    it("con esa cookie la app funciona: /auth/me, la lista, crear una tarea y el resumen de tiempos", async () => {
        const { agente, post } = await entrarADemo();
        const me = await agente.get(`${API}/auth/me`);
        assert.equal(me.status, 200);
        assert.equal(me.body.datos.es_demo, true);
        const lista = await agente.get(`${API}/tareas`);
        assert.equal(lista.status, 200);
        assert.ok(lista.body.datos.length >= 6, `la lista trae ${lista.body.datos.length}`);
        const nueva = await post("/tareas", { titulo: "Mi primera tarea en la demo", prioridad: "media" });
        assert.equal(nueva.status, 201, nueva.body.mensaje);
        assert.equal((await agente.get(`${API}/pomodoros/activo`)).status, 200);
    });

    it("registra demo_creada en log_accesos con la cuenta y la IP; nunca el correo ni la contraseña", async () => {
        const { r } = await entrarADemo();
        const [[{ id }]] = await pool.query("SELECT id FROM usuarios WHERE uuid = ?", [r.body.datos.id]);
        const [filas] = await pool.query("SELECT usuario_id, usuario_intentado, detalle, ip FROM log_accesos WHERE evento = 'demo_creada'");
        assert.equal(filas.length, 1);
        assert.equal(filas[0].usuario_id, id);
        assert.equal(filas[0].usuario_intentado, null);
        assert.equal(filas[0].detalle, null);
        assert.ok(filas[0].ip);
    });

    it("la contraseña es un secreto al azar de costo 12, distinto en cada demo", async () => {
        await entrarADemo();
        await entrarADemo();
        const [filas] = await pool.query("SELECT password_hash FROM usuarios WHERE es_demo = 1");
        assert.equal(filas.length, 2);
        assert.ok(filas.every((f) => f.password_hash.startsWith("$2b$12$")));
        assert.notEqual(filas[0].password_hash, filas[1].password_hash);
    });
});

describe("POST /auth/demo con una sesión abierta", () => {
    it("dentro de una demo vigente: 200 con la misma cuenta, sin crear otra ni registrar otro evento", async () => {
        const { agente, r } = await entrarADemo();
        const otra = await pedirDemo(agente);
        assert.equal(otra.status, 200);
        assert.equal(otra.body.mensaje, "Sigues en tu demo.");
        assert.equal(otra.body.datos.id, r.body.datos.id);
        assert.equal(otra.headers["set-cookie"], undefined);
        assert.equal(await demos(), 1);
        assert.equal(await contar("SELECT COUNT(*) AS n FROM log_accesos WHERE evento = 'demo_creada'"), 1);
    });

    it("con una cuenta real: 409, la sesión real sigue y no se crea ninguna demo", async () => {
        const real = await usuarioConSesion();
        const r = await pedirDemo(real.agente);
        assert.equal(r.status, 409);
        assert.equal(r.body.mensaje, "Ya tienes una sesión iniciada con tu cuenta. Cierra sesión para probar la demo.");
        assert.equal(r.headers["set-cookie"], undefined);
        assert.equal(await demos(), 0);
        assert.equal((await real.get("/auth/me")).body.datos.correo, real.usuario.correo);
    });

    it("con una demo vencida: crea una demo nueva y su cookie reemplaza a la vieja", async () => {
        const { agente, r } = await entrarADemo();
        await pool.query("UPDATE usuarios SET vence_en = NOW() - INTERVAL 1 SECOND WHERE uuid = ?", [r.body.datos.id]);
        const nueva = await pedirDemo(agente);
        assert.equal(nueva.status, 201);
        assert.notEqual(nueva.body.datos.id, r.body.datos.id);
        assert.equal((await agente.get(`${API}/auth/me`)).body.datos.id, nueva.body.datos.id);
    });

    it("con una cookie alterada: la ignora y crea una demo", async () => {
        const r = await request(app).post(`${API}/auth/demo`).set("Content-Type", "application/json")
            .set("Cookie", "token=no.es.un.jwt").send({});
        assert.equal(r.status, 201);
    });
});

describe("POST /auth/demo solo acepta JSON (sin token CSRF, ningún otro sitio puede crear una demo)", () => {
    it("sin Content-Type y sin cuerpo → 415", async () => {
        const r = await request(app).post(`${API}/auth/demo`);
        assert.equal(r.status, 415);
        assert.equal(await demos(), 0);
    });

    it("como formulario HTML (application/x-www-form-urlencoded o text/plain) → 415", async () => {
        for (const tipo of ["application/x-www-form-urlencoded", "text/plain", "multipart/form-data; boundary=x"]) {
            const r = await request(app).post(`${API}/auth/demo`).set("Content-Type", tipo).send("a=1");
            assert.equal(r.status, 415, tipo);
        }
        assert.equal(await demos(), 0);
    });

    it("GET /auth/demo → 405 (solo POST)", async () => {
        const r = await request(app).get(`${API}/auth/demo`);
        assert.equal(r.status, 405);
    });

    it("GET /configuracion → demo_activa: true y la duración de la demo (para la ayuda del botón)", async () => {
        const r = await request(app).get(`${API}/configuracion`);
        assert.deepEqual(r.body.datos, { registro_abierto: true, demo_activa: true, demo_duracion_segundos: env.demo.segundos });
    });
});

describe("Límites de la demo", () => {
    it("por IP contado en la base: con DEMO_POR_IP demos en la última hora → 429 con Retry-After, sin crear", async () => {
        await entrarADemo(); // deja una fila demo_creada con la IP que ve la app
        const [[{ ip }]] = await pool.query("SELECT ip FROM log_accesos WHERE evento = 'demo_creada'");
        for (let i = 1; i < env.demo.porIp; i++) {
            await pool.query("INSERT INTO log_accesos (evento, ip, fecha_hora) VALUES ('demo_creada', ?, NOW() - INTERVAL 10 MINUTE)", [ip]);
        }
        const r = await pedirDemo();
        assert.equal(r.status, 429);
        // La más vieja de la ventana tiene 10 min: faltan 50 para que salga.
        assert.equal(r.body.mensaje, "Ya creaste varias demos. Espera 50 minutos.");
        const retry = Number(r.headers["retry-after"]);
        assert.ok(retry > 49 * 60 && retry <= 50 * 60, `Retry-After ${retry}`);
        assert.equal(await demos(), 1);
    });

    it("por IP: las de hace más de una hora y las de otra IP no cuentan", async () => {
        for (let i = 0; i < env.demo.porIp; i++) {
            await pool.query("INSERT INTO log_accesos (evento, ip, fecha_hora) VALUES ('demo_creada', '::ffff:127.0.0.1', NOW() - INTERVAL 61 MINUTE)");
            await pool.query("INSERT INTO log_accesos (evento, ip, fecha_hora) VALUES ('demo_creada', '203.0.113.9', NOW())");
        }
        assert.equal((await pedirDemo()).status, 201);
    });

    it(`total: con ${50} demos vigentes → 503; las vencidas no cuentan`, async () => {
        assert.equal(env.demo.maximoActivas, 50);
        await insertarDemos(10, { vencidas: true });
        await insertarDemos(env.demo.maximoActivas - 1);
        assert.equal((await pedirDemo()).status, 201); // la número 50
        const r = await pedirDemo();
        assert.equal(r.status, 503);
        assert.equal(r.body.mensaje, "La demo está llena en este momento. Intenta en unos minutos.");
        assert.equal(r.headers["set-cookie"], undefined);
        assert.equal(await contar("SELECT COUNT(*) AS n FROM usuarios WHERE es_demo = 1 AND vence_en > NOW()"), 50);
    });

    it(`${MAXIMO_TAREAS_DEMO} tareas por demo, contando las eliminadas → la 31 da 409`, async () => {
        const { r, post } = await entrarADemo();
        const [[{ id }]] = await pool.query("SELECT id FROM usuarios WHERE uuid = ?", [r.body.datos.id]);
        for (let i = TAREAS_DE_EJEMPLO.length; i < MAXIMO_TAREAS_DEMO - 1; i++) {
            await pool.query("INSERT INTO tareas (uuid, usuario_id, titulo, prioridad, fecha_inicio, estado) VALUES (UUID(), ?, ?, 'baja', CURDATE(), 'activo')", [id, `Relleno ${i}`]);
        }
        // Una eliminada: sigue contando.
        await pool.query("UPDATE tareas SET estado = 'inactivo' WHERE usuario_id = ? AND titulo = 'Relleno 8'", [id]);
        assert.equal((await post("/tareas", { titulo: "La número 30", prioridad: "media" })).status, 201);
        const r31 = await post("/tareas", { titulo: "La número 31", prioridad: "media" });
        assert.equal(r31.status, 409);
        assert.equal(r31.body.mensaje, "La demo permite hasta 30 tareas, contando las eliminadas.");
        assert.equal(await contar("SELECT COUNT(*) AS n FROM tareas WHERE usuario_id = ?", [id]), MAXIMO_TAREAS_DEMO);
    });

    it("una cuenta real no tiene ese límite", async () => {
        const real = await usuarioConSesion();
        for (let i = 0; i < MAXIMO_TAREAS_DEMO; i++) {
            await pool.query("INSERT INTO tareas (uuid, usuario_id, titulo, prioridad, fecha_inicio, estado) VALUES (UUID(), ?, ?, 'baja', CURDATE(), 'activo')", [real.usuario.id, `Real ${i}`]);
        }
        assert.equal((await real.post("/tareas", { titulo: "La número 31", prioridad: "media" })).status, 201);
    });
});
