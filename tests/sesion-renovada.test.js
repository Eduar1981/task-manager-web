// sesion-renovada.test.js — La sesión se renueva con el uso (ADR-024), con reloj simulado.
//
// Error real (2026-12-29): la sesión vencía a las 2 h fijas del inicio de sesión y un ciclo de
// pomodoros de fábrica dura 130 min (4 × 25 + 3 × 5 + 15): sacó a Eduar de la app en pleno
// descanso largo. Ahora vence tras 2 h SIN uso y, como máximo, 12 h después del inicio.
//
// Reloj simulado: mock.timers con la API "Date". jsonwebtoken firma y revisa con Date.now(), así
// que avanzar el reloj es avanzar el tiempo para la sesión. La base sigue con su hora real (las
// pruebas no dependen de ella).
//
// Las cookies se guardan a mano y se envían aunque su Max-Age haya pasado: así se prueba que el
// SERVIDOR rechaza el token vencido (un navegador, además, la borraría por su Max-Age, que se
// revisa aparte).
import { after, afterEach, beforeEach, describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { randomBytes } from "node:crypto";
import { tmpdir } from "node:os";
import jwt from "jsonwebtoken";

process.env.DEMO_ACTIVA = "true";
process.env.DEMO_POR_IP = "100";
const { app, pool, env, request, API, limpiarBase, crearUsuario, leerCookie, lineaCookie } = await import("./ayudas/preparar.js");
const { crearRenovador, RENOVAR_CADA_MS } = await import("../public/js/utilidades/sesion-viva.js");

const MINUTO = 60 * 1000;
const HORA = 60 * MINUTO;

beforeEach(async () => {
    await limpiarBase();
    mock.timers.enable({ apis: ["Date"], now: Date.now() });
});
afterEach(() => mock.timers.reset());
after(() => pool.end());

const avanzar = (ms) => mock.timers.tick(ms);

/** Un navegador mínimo: guarda token y csrf_token de cada respuesta y los envía. */
function navegador() {
    const cookies = {};
    const guardar = (r) => {
        for (const nombre of ["token", "csrf_token"]) {
            const valor = leerCookie(r, nombre);
            if (valor !== undefined) cookies[nombre] = valor;
        }
        return r;
    };
    const cabecera = () => Object.entries(cookies).filter(([, v]) => v).map(([k, v]) => `${k}=${v}`).join("; ");
    return {
        cookies,
        guardar,
        token: () => jwt.decode(cookies.token),
        get: (ruta) => request(app).get(API + ruta).set("Cookie", cabecera()).then(guardar),
        post: (ruta, datos = {}) => request(app).post(API + ruta).set("Cookie", cabecera()).set("X-CSRF-Token", cookies.csrf_token ?? "").send(datos).then(guardar),
    };
}

async function entrar() {
    const usuario = await crearUsuario();
    const nav = navegador();
    const r = await request(app).post(`${API}/auth/login`).send({ correo: usuario.correo, password: usuario.password });
    assert.equal(r.status, 200);
    nav.guardar(r);
    return { usuario, nav };
}

/** La página mientras corre algo: GET /auth/me cada 10 minutos, durante `ms`. */
async function paginaRenovando(nav, ms) {
    for (let pasado = 0; pasado < ms; pasado += RENOVAR_CADA_MS) {
        avanzar(Math.min(RENOVAR_CADA_MS, ms - pasado));
        const r = await nav.get("/auth/me");
        assert.equal(r.status, 200, `a los ${Math.round((pasado + RENOVAR_CADA_MS) / MINUTO)} min`);
    }
}

describe("2 h sin uso", () => {
    it("sin ninguna petición, vence a las 2 h y dice que fue por inactividad", async () => {
        const { nav } = await entrar();
        avanzar(2 * HORA - 1000);
        // (esta petición renueva; para probar el vencimiento se usa otro navegador con el mismo token)
        const copia = navegador();
        Object.assign(copia.cookies, nav.cookies);
        assert.equal((await copia.get("/tareas")).status, 200, "a las 1:59:59 todavía vale");
        avanzar(2000);
        const r = await nav.get("/tareas");
        assert.equal(r.status, 401);
        assert.equal(r.body.mensaje, "Tu sesión terminó por inactividad. Inicia sesión de nuevo.");
    });

    it("cada petición la renueva: 2 h más desde la última, y la cookie dura lo mismo que el token", async () => {
        const { nav } = await entrar();
        for (let i = 0; i < 3; i++) {
            avanzar(HORA + 50 * MINUTO); // 1 h 50 min sin uso, tres veces seguidas: 5 h 30 min en total
            const r = await nav.get("/tareas");
            assert.equal(r.status, 200, `vuelta ${i + 1}`);
            const { iat, exp } = nav.token();
            assert.equal(exp - iat, 2 * 60 * 60);
            assert.match(lineaCookie(r, "token"), /Max-Age=7200/);
        }
        avanzar(2 * HORA + 1000);
        assert.equal((await nav.get("/tareas")).status, 401);
    });

    it("se renueva como mucho una vez por minuto (no firma un token en cada petición)", async () => {
        const { nav } = await entrar();
        avanzar(30 * 1000);
        assert.equal(leerCookie(await nav.get("/tareas"), "token"), undefined);
        avanzar(31 * 1000);
        assert.ok(leerCookie(await nav.get("/tareas"), "token"));
    });
});

describe("Ciclo de pomodoros de fábrica: 130 min", () => {
    it("el ciclo entero (4 × 25 + 3 × 5 + 15) con la página renovando: nunca vence, y al terminar quedan 2 h", async () => {
        const { nav } = await entrar();
        // Lo que hace la página: pregunta al servidor al empezar y terminar cada pomodoro…
        const eventos = [25, 30, 55, 60, 85, 90, 115]; // fin del 1.º, inicio del 2.º, … fin del 4.º
        let ahora = 0;
        for (const minuto of eventos) {
            // …y entre medio renueva cada 10 min (sesion-viva.js) mientras corre algo.
            await paginaRenovando(nav, (minuto - ahora) * MINUTO);
            assert.equal((await nav.get("/pomodoros/activo")).status, 200, `minuto ${minuto}`);
            ahora = minuto;
        }
        // Descanso largo de 15 min (solo en el navegador): la página sigue renovando.
        await paginaRenovando(nav, 15 * MINUTO);
        const r = await nav.get("/pomodoros/activo");
        assert.equal(r.status, 200, "minuto 130: el descanso largo terminó con la sesión abierta");
        const { exp } = nav.token();
        assert.ok(exp * 1000 - Date.now() >= 2 * HORA - 60 * 1000, "y le quedan 2 h");
    });

    it("el error de antes: el mismo ciclo SIN peticiones durante el descanso largo ya no vence a las 2 h del inicio", async () => {
        const { nav } = await entrar();
        for (const minuto of [25, 30, 55, 60, 85, 90, 115]) {
            avanzar((minuto - (nav.ultimo ?? 0)) * MINUTO);
            nav.ultimo = minuto;
            assert.equal((await nav.get("/pomodoros/activo")).status, 200, `minuto ${minuto}`);
        }
        avanzar(15 * MINUTO); // descanso largo sin tocar nada: minuto 130 (antes vencía en el 120)
        assert.equal((await nav.get("/pomodoros/activo")).status, 200);
    });
});

describe("Pomodoro de 120 min", () => {
    it("la página renueva cada 10 min: no vence en medio ni al final", async () => {
        const { nav } = await entrar();
        const tarea = await nav.post("/tareas", { titulo: "Escribir el informe largo" });
        assert.equal(tarea.status, 201);
        const inicio = await nav.post(`/tareas/${tarea.body.datos.id}/pomodoros`, {
            configuracion: { trabajo_minutos: 120, descanso_minutos: 5, descanso_largo_minutos: 15, pomodoros_por_ciclo: 4 }, guardar_en: "tarea",
        });
        assert.equal(inicio.status, 201);
        assert.equal(inicio.body.datos.duracion_planeada_segundos, 120 * 60);
        await paginaRenovando(nav, 120 * MINUTO);
        avanzar(1000);
        assert.equal((await nav.get("/pomodoros/activo")).status, 200, "al terminar los 120 min la sesión sigue abierta");
    });

    it("sin la renovación de la página, 120 min sin peticiones más un poco sí vencerían (por eso la página renueva)", async () => {
        const { nav } = await entrar();
        avanzar(2 * HORA + 1000);
        assert.equal((await nav.get("/pomodoros/activo")).status, 401);
    });

    it("la página: con un pomodoro de 120 min, pide /auth/me cada 10 min y nunca dos a la vez", async () => {
        let ultima = Date.now();
        const pedidas = [];
        const renovador = crearRenovador({
            renovar: async () => { pedidas.push(Date.now()); ultima = Date.now(); },
            ultimaActividad: () => ultima,
        });
        for (let s = 0; s <= 120 * 60; s++) { // un tic por segundo (como con la pestaña oculta)
            renovador.revisar({ hayAlgo: true, esDemo: false });
            await Promise.resolve(); // deja terminar la petición simulada
            avanzar(1000);
        }
        assert.equal(pedidas.length, 12);
        for (let i = 1; i < pedidas.length; i++) assert.ok(pedidas[i] - pedidas[i - 1] >= RENOVAR_CADA_MS);
    });

    it("la página no renueva si no corre nada, si es una demo, ni si ya habló con el servidor hace poco", () => {
        let pedidas = 0;
        let ultima = Date.now() - RENOVAR_CADA_MS;
        const renovador = crearRenovador({ renovar: async () => { pedidas++; }, ultimaActividad: () => ultima });
        assert.equal(renovador.revisar({ hayAlgo: false, esDemo: false }), false);
        assert.equal(renovador.revisar({ hayAlgo: true, esDemo: true }), false);
        ultima = Date.now() - 1000;
        assert.equal(renovador.revisar({ hayAlgo: true, esDemo: false }), false);
        assert.equal(pedidas, 0);
    });
});

describe("Si aun así vence, al volver a entrar el pomodoro sigue", () => {
    it("la sesión vence con un pomodoro en marcha; al entrar de nuevo es el mismo, con su misma hora de fin", async () => {
        const { usuario, nav } = await entrar();
        const tarea = await nav.post("/tareas", { titulo: "Revisar contratos" });
        const inicio = await nav.post(`/tareas/${tarea.body.datos.id}/pomodoros`, {
            configuracion: { trabajo_minutos: 120, descanso_minutos: 5, descanso_largo_minutos: 15, pomodoros_por_ciclo: 4 }, guardar_en: "tarea",
        });
        assert.equal(inicio.status, 201);
        // Cerró la pestaña: nadie renueva. La sesión vence (el pomodoro vive en el servidor).
        avanzar(2 * HORA + 1000);
        assert.equal((await nav.get("/pomodoros/activo")).status, 401);
        // Vuelve a entrar.
        const otra = navegador();
        otra.guardar(await request(app).post(`${API}/auth/login`).send({ correo: usuario.correo, password: usuario.password }));
        const activo = await otra.get("/pomodoros/activo");
        assert.equal(activo.status, 200);
        assert.equal(activo.body.datos.id, inicio.body.datos.id, "el mismo pomodoro");
        assert.equal(activo.body.datos.fin_planeado, inicio.body.datos.fin_planeado, "con su misma hora de fin: no se perdió ni se reinició");
    });
});

describe("Tope de 12 h", () => {
    it("usándola sin parar, vence 12 h después del inicio de sesión, con su propio mensaje", async () => {
        const { nav } = await entrar();
        const { ini } = nav.token();
        await paginaRenovando(nav, 12 * HORA - 2 * MINUTO);
        assert.equal(nav.token().exp, ini + 12 * 60 * 60, "el último token vence justo en el tope");
        avanzar(2 * MINUTO + 1000);
        const r = await nav.get("/tareas");
        assert.equal(r.status, 401);
        assert.equal(r.body.mensaje, "Tu sesión llegó a su tiempo máximo. Inicia sesión de nuevo.");
    });

    it("cerca del tope, la cookie dura solo lo que falta (no 2 h), y en el tope ya no se renueva", async () => {
        const { nav } = await entrar();
        await paginaRenovando(nav, 9 * HORA); // el último token vence a las 11 h
        avanzar(HORA + 10 * MINUTO); // 10 h 10 min: 2 h más pasarían del tope, así que vence a las 12 h
        assert.match(lineaCookie(await nav.get("/tareas"), "token"), /Max-Age=6600/);
        avanzar(30 * MINUTO); // ya vence en el tope: no hay nada que renovar
        assert.equal(leerCookie(await nav.get("/tareas"), "token"), undefined);
    });

    it("la hora del inicio va firmada: cambiarla invalida el token", async () => {
        const { nav } = await entrar();
        const [cabeza, , firma] = nav.cookies.token.split(".");
        const datos = { ...nav.token(), ini: Math.floor(Date.now() / 1000) + 10 * 60 * 60 };
        nav.cookies.token = `${cabeza}.${Buffer.from(JSON.stringify(datos)).toString("base64url")}.${firma}`;
        assert.equal((await nav.get("/tareas")).status, 401);
    });

    it("un token de antes de este cambio (sin ini) cuenta las 12 h desde que se firmó", async () => {
        const usuario = await crearUsuario();
        const nav = navegador();
        nav.cookies.token = jwt.sign({ sub: usuario.uuid }, env.sesion.secreto, { algorithm: "HS256", expiresIn: 7200 });
        const firmado = Math.floor(Date.now() / 1000);
        avanzar(HORA);
        assert.equal((await nav.get("/tareas")).status, 200);
        assert.equal(nav.token().ini, firmado);
    });
});

describe("Token CSRF al renovar", () => {
    it("la cookie csrf_token conserva su valor y dura lo mismo que la sesión; los POST siguen funcionando a las 3 h", async () => {
        const { nav } = await entrar();
        const csrf = nav.cookies.csrf_token;
        avanzar(HORA + 30 * MINUTO);
        const r = await nav.get("/tareas");
        assert.equal(leerCookie(r, "csrf_token"), csrf, "mismo valor: las otras pestañas lo siguen usando");
        assert.match(lineaCookie(r, "csrf_token"), /Max-Age=7200/);
        avanzar(HORA + 30 * MINUTO);
        assert.equal((await nav.post("/tareas", { titulo: "Después de 3 horas" })).status, 201);
    });

    it("sin cookie csrf_token, la renovación entrega una nueva, una sola vez aunque sea /auth/me", async () => {
        const { nav } = await entrar();
        delete nav.cookies.csrf_token;
        avanzar(5 * MINUTO);
        const r = await nav.get("/auth/me");
        const lineas = (r.headers["set-cookie"] ?? []).filter((c) => c.startsWith("csrf_token="));
        assert.equal(lineas.length, 1);
        assert.match(lineas[0], /Max-Age=7200/);
        assert.equal((await nav.post("/tareas", { titulo: "Con el token nuevo" })).status, 201);
    });
});

describe("Demo", () => {
    it("nunca se renueva: aunque se use cada 10 min, vence con su cuenta", async () => {
        const nav = navegador();
        const creada = await request(app).post(`${API}/auth/demo`).set("Content-Type", "application/json").send({});
        assert.equal(creada.status, 201);
        nav.guardar(creada);
        const { exp } = nav.token();
        assert.equal(nav.token().ini, undefined, "la demo no lleva hora de inicio: no se renueva");
        const pasos = Math.floor((env.demo.segundos * 1000 - MINUTO) / RENOVAR_CADA_MS);
        for (let i = 0; i < pasos; i++) {
            avanzar(RENOVAR_CADA_MS);
            const r = await nav.get("/auth/me");
            assert.equal(r.status, 200);
            assert.equal(leerCookie(r, "token"), undefined, "ningún token nuevo");
        }
        assert.equal(nav.token().exp, exp);
        mock.timers.setTime(exp * 1000 + 1000);
        assert.equal((await nav.get("/auth/me")).status, 401);
    });
});

describe("SESION_MAXIMA (config/env.js)", () => {
    const ENV_JS = new URL("../src/config/env.js", import.meta.url).href;
    const secreto = () => randomBytes(48).toString("base64url");
    const cargar = (variables) => new Promise((resolver) => {
        const base = { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, DB_USER: "task_manager", DB_NAME: "task_manager_test", JWT_SECRET: secreto(), CSRF_SECRET: secreto() };
        const codigo = `const { env } = await import(${JSON.stringify(ENV_JS)}); console.log(JSON.stringify(env.sesion.maximaSegundos));`;
        execFile(process.execPath, ["--input-type=module", "-e", codigo], { cwd: tmpdir(), env: { ...base, ...variables } },
            (error, salida, errores) => resolver({ codigo: error?.code ?? 0, valor: salida.trim(), errores }));
    });

    it("por defecto 12 h; se puede cambiar; menor que JWT_EXPIRES_IN no arranca", async () => {
        assert.equal((await cargar({})).valor, "43200");
        assert.equal((await cargar({ SESION_MAXIMA: "8h" })).valor, "28800");
        const malo = await cargar({ SESION_MAXIMA: "1h", JWT_EXPIRES_IN: "2h" });
        assert.equal(malo.codigo, 1);
        assert.match(malo.errores, /SESION_MAXIMA \(1h\) no puede ser menor que JWT_EXPIRES_IN \(2h\)/);
    });
});
