// pomodoro.test.js — Los ENDPOINTS del pomodoro por HTTP (iteración 11).
// RF-13, RF-16, RF-40 a RF-45, RN-07 a RN-09, RN-11. El modelo tiene sus propias
// pruebas en sesion-pomodoro.test.js; aquí se prueba lo que ve el cliente: códigos,
// mensajes, forma de la respuesta, sesión, CSRF y los cambios en las tareas.
// Para "adelantar el reloj" se mueve el `inicio` en la base de pruebas (SDD §9).
import { describe, it, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { app, pool, request, API, limpiarBase, usuarioConSesion, entrar } from "./ayudas/preparar.js";

after(() => pool.end());

const empezoHace = (uuidSesion, segundos) =>
    pool.query("UPDATE sesiones_pomodoro SET inicio = NOW() - INTERVAL ? SECOND WHERE uuid = ?", [segundos, uuidSesion]);
const contarSesiones = async (uuidTarea) => {
    const [[{ n }]] = await pool.query(
        "SELECT COUNT(*) AS n FROM sesiones_pomodoro s JOIN tareas t ON t.id = s.tarea_id WHERE t.uuid = ?", [uuidTarea]);
    return Number(n);
};
const ISO_COLOMBIA = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}-05:00$/;
const UUID_INEXISTENTE = "00000000-0000-4000-8000-000000000000";

let ana, beto, tarea;
beforeEach(async () => {
    await limpiarBase();
    ana = await usuarioConSesion();
    beto = await usuarioConSesion();
    tarea = (await ana.post("/tareas", { titulo: "Pagar arriendo" })).body.datos;
});

const iniciar = (quien = ana, uuid = tarea.id) => quien.post(`/tareas/${uuid}/pomodoros`);

// ---------- Sesión y CSRF ----------

describe("Protección: sesión (401), CSRF (403) y métodos (405)", () => {
    it("sin sesión → 401 en los tres endpoints", async () => {
        assert.equal((await request(app).post(`${API}/tareas/${tarea.id}/pomodoros`)).status, 401);
        assert.equal((await request(app).get(`${API}/pomodoros/activo`)).status, 401);
        assert.equal((await request(app).post(`${API}/pomodoros/${UUID_INEXISTENTE}/terminar`)).status, 401);
    });

    it("POST sin token CSRF → 403 y no crea nada", async () => {
        assert.equal((await ana.agente.post(`${API}/tareas/${tarea.id}/pomodoros`)).status, 403);
        assert.equal(await contarSesiones(tarea.id), 0);
        const { id } = (await iniciar()).body.datos;
        assert.equal((await ana.agente.post(`${API}/pomodoros/${id}/terminar`)).status, 403);
        assert.equal((await ana.get("/pomodoros/activo")).body.datos.id, id, "sigue en curso");
    });

    it("método no permitido → 405 con Allow", async () => {
        const r1 = await ana.get(`/tareas/${tarea.id}/pomodoros`);
        assert.equal(r1.status, 405);
        assert.equal(r1.headers.allow, "POST");
        const r2 = await ana.delete("/pomodoros/activo");
        assert.equal(r2.status, 405);
        assert.equal(r2.headers.allow, "GET");
        assert.equal((await ana.get(`/pomodoros/${UUID_INEXISTENTE}/terminar`)).headers.allow, "POST");
    });
});

// ---------- Iniciar ----------

describe("POST /tareas/{uuid}/pomodoros — Iniciar (RF-40, RF-41)", () => {
    it("→ 201 con la sesión en curso, en hora de Colombia y sin ids internos", async () => {
        const r = await iniciar();
        assert.equal(r.status, 201);
        assert.equal(r.body.mensaje, "Pomodoro iniciado.");
        const s = r.body.datos;
        // SDD 1.20: pomodoros_por_ciclo (el «de 4» de «2 de 4») sale de la copia de la sesión.
        assert.deepEqual(Object.keys(s).sort(), ["ahora", "duracion_planeada_segundos", "fin_planeado", "id", "inicio",
            "numero_en_ciclo", "pomodoros_por_ciclo", "resultado", "segundos_restantes", "tarea"]);
        assert.equal(s.pomodoros_por_ciclo, 4);
        assert.deepEqual(s.tarea, { id: tarea.id, titulo: "Pagar arriendo" });
        assert.match(s.id, /^[0-9a-f-]{36}$/);
        assert.match(s.inicio, ISO_COLOMBIA);
        assert.match(s.ahora, ISO_COLOMBIA);
        assert.equal(Date.parse(s.fin_planeado) - Date.parse(s.inicio), 1500 * 1000);
        assert.equal(s.resultado, "en_curso");
        assert.ok(s.segundos_restantes >= 1499);
        assert.equal(s.numero_en_ciclo, 1);
    });

    it("ignora los tiempos que mande el cliente (RN-07)", async () => {
        const r = await ana.post(`/tareas/${tarea.id}/pomodoros`, { inicio: "2020-01-01T00:00:00-05:00", duracion_planeada_segundos: 60, resultado: "completado" });
        assert.equal(r.status, 201);
        assert.ok(Math.abs(Date.parse(r.body.datos.inicio) - Date.now()) < 10_000, "el inicio es ahora, no 2020");
        assert.equal(r.body.datos.duracion_planeada_segundos, 1500);
        assert.equal(r.body.datos.resultado, "en_curso");
    });

    it("con configuración (1.20): acepta minutos y ciclo, pero nunca horas de inicio o fin ni segundos (RN-07)", async () => {
        const r = await ana.post(`/tareas/${tarea.id}/pomodoros`, {
            configuracion: {
                trabajo_minutos: 30, descanso_minutos: 5, descanso_largo_minutos: 15, pomodoros_por_ciclo: 4,
                trabajo_segundos: 5, inicio: "2020-01-01T00:00:00-05:00", // de más: se descartan
            },
            guardar_en: "tarea",
            inicio: "2020-01-01T00:00:00-05:00",
            fin: "2020-01-01T00:01:00-05:00",
            duracion_planeada_segundos: 60,
            duracion_segundos: 60,
            segundos_restantes: 1,
            resultado: "completado",
        });
        assert.equal(r.status, 201);
        const s = r.body.datos;
        assert.ok(Math.abs(Date.parse(s.inicio) - Date.now()) < 10_000, "el inicio es ahora, no 2020");
        assert.equal(s.duracion_planeada_segundos, 1800, "30 min × 60, calculado por el servidor");
        assert.equal(Date.parse(s.fin_planeado) - Date.parse(s.inicio), 1800 * 1000);
        assert.ok(s.segundos_restantes >= 1799);
        assert.equal(s.resultado, "en_curso");
        assert.equal(s.fin, undefined);
    });

    it("tarea completada → 409 con su mensaje", async () => {
        await ana.patch(`/tareas/${tarea.id}`, { completada: true });
        const r = await iniciar();
        assert.equal(r.status, 409);
        assert.equal(r.body.mensaje, "Esta tarea ya está completada. Reábrela para trabajar en ella.");
    });

    it("tarea de otro usuario, eliminada o inexistente → 404 con el mismo mensaje", async () => {
        const deBeto = (await beto.post("/tareas", { titulo: "De Beto" })).body.datos;
        const eliminada = (await ana.post("/tareas", { titulo: "Eliminada" })).body.datos;
        await ana.delete(`/tareas/${eliminada.id}`);
        for (const uuid of [deBeto.id, eliminada.id, UUID_INEXISTENTE, "no-es-un-uuid"]) {
            const r = await iniciar(ana, uuid);
            assert.equal(r.status, 404, uuid);
            assert.equal(r.body.mensaje, "No encontramos esa tarea.");
        }
    });

    it("con uno en curso → 409 «Ya tienes un pomodoro en curso en «Pagar arriendo».»", async () => {
        await iniciar();
        const otra = (await ana.post("/tareas", { titulo: "Revisar el SDD" })).body.datos;
        const r = await iniciar(ana, otra.id);
        assert.equal(r.status, 409);
        assert.equal(r.body.mensaje, "Ya tienes un pomodoro en curso en «Pagar arriendo».");
    });

    it("dos pestañas inician a la vez → una 201 y otra 409 (RN-08)", async () => {
        const otra = (await ana.post("/tareas", { titulo: "Otra" })).body.datos;
        const codigos = (await Promise.all([iniciar(), iniciar(ana, otra.id)])).map((r) => r.status).sort();
        assert.deepEqual(codigos, [201, 409]);
    });
});

// ---------- Activo ----------

describe("GET /pomodoros/activo — Recuperar el temporizador (RF-42, RF-43, RF-45)", () => {
    it("sin pomodoro → 200 con datos: null y sin meta", async () => {
        const r = await ana.get("/pomodoros/activo");
        assert.equal(r.status, 200);
        assert.equal(r.body.datos, null);
        assert.equal(r.body.meta, undefined);
    });

    it("iniciado hace 10 min → ~900 s restantes", async () => {
        const { id } = (await iniciar()).body.datos;
        await empezoHace(id, 600);
        const s = (await ana.get("/pomodoros/activo")).body.datos;
        assert.equal(s.id, id);
        assert.ok(s.segundos_restantes >= 899 && s.segundos_restantes <= 900);
    });

    it("con una sesión NUEVA (otro login, RF-45) se recupera el mismo pomodoro", async () => {
        const { id } = (await iniciar()).body.datos;
        const otraVez = await entrar(ana.usuario.correo, ana.usuario.password);
        assert.equal((await otraVez.get("/pomodoros/activo")).body.datos.id, id);
    });

    it("vencido hace 3 h → datos: null y meta.cerrado completado con 1500 s, una sola vez", async () => {
        const { id } = (await iniciar()).body.datos;
        await empezoHace(id, 3 * 3600);
        const r = await ana.get("/pomodoros/activo");
        assert.equal(r.body.datos, null);
        const c = r.body.meta.cerrado;
        assert.equal(c.id, id);
        assert.equal(c.resultado, "completado");
        assert.equal(c.duracion_segundos, 1500);
        assert.equal(Date.parse(c.fin) - Date.parse(c.inicio), 1500 * 1000);
        assert.equal(c.segundos_restantes, undefined);
        assert.equal(c.descanso_minutos, 5);
        assert.equal((await ana.get("/pomodoros/activo")).body.meta, undefined);
    });

    it("no muestra el pomodoro de otro usuario", async () => {
        await iniciar();
        assert.equal((await beto.get("/pomodoros/activo")).body.datos, null);
    });
});

// ---------- Terminar ----------

describe("POST /pomodoros/{uuid}/terminar — Terminar (RF-44)", () => {
    it("a los 6 min 18 s → 200 interrumpido con 378 s", async () => {
        const { id } = (await iniciar()).body.datos;
        await empezoHace(id, 378);
        const r = await ana.post(`/pomodoros/${id}/terminar`);
        assert.equal(r.status, 200);
        assert.equal(r.body.mensaje, "Pomodoro terminado.");
        const s = r.body.datos;
        assert.deepEqual(Object.keys(s).sort(), ["duracion_planeada_segundos", "duracion_segundos", "fin", "fin_planeado", "id",
            "inicio", "numero_en_ciclo", "pomodoros_por_ciclo", "resultado", "tarea"]);
        assert.equal(s.resultado, "interrumpido");
        assert.ok(Math.abs(s.duracion_segundos - 378) <= 1);
        assert.match(s.fin, ISO_COLOMBIA);
    });

    it("al llegar a 25 min → «Pomodoro completado.» con el descanso", async () => {
        const { id } = (await iniciar()).body.datos;
        await empezoHace(id, 1500);
        const r = await ana.post(`/pomodoros/${id}/terminar`);
        assert.equal(r.body.mensaje, "Pomodoro completado.");
        assert.equal(r.body.datos.duracion_segundos, 1500);
        assert.equal(r.body.datos.descanso_minutos, 5);
        assert.equal(r.body.datos.completados_en_ciclo, 1);
    });

    it("terminar dos veces → 409; el de otro usuario o inexistente → 404", async () => {
        const { id } = (await iniciar()).body.datos;
        await ana.post(`/pomodoros/${id}/terminar`);
        const otraVez = await ana.post(`/pomodoros/${id}/terminar`);
        assert.equal(otraVez.status, 409);
        assert.equal(otraVez.body.mensaje, "Este pomodoro ya terminó.");
        for (const [quien, uuid] of [[beto, id], [ana, UUID_INEXISTENTE]]) {
            const r = await quien.post(`/pomodoros/${uuid}/terminar`);
            assert.equal(r.status, 404);
            assert.equal(r.body.mensaje, "No encontramos ese pomodoro.");
        }
    });
});

// ---------- Tareas: tiempo invertido y RN-11 ----------

describe("Tiempo invertido en el detalle de la tarea (RF-13)", () => {
    it("trae segundos y conteos de las terminadas; la lista no los trae", async () => {
        const { id } = (await iniciar()).body.datos;
        await empezoHace(id, 378);
        await ana.post(`/pomodoros/${id}/terminar`);
        const d = (await ana.get(`/tareas/${tarea.id}`)).body.datos;
        assert.ok(Math.abs(d.tiempo_invertido_segundos - 378) <= 1);
        assert.equal(d.pomodoros_completados, 0);
        assert.equal(d.pomodoros_interrumpidos, 1);
        assert.equal((await ana.get("/tareas")).body.datos[0].tiempo_invertido_segundos, undefined);
    });

    it("un pomodoro abandonado hace 3 h ya cuenta 1500 s sin consultar antes el activo (RN-09)", async () => {
        const { id } = (await iniciar()).body.datos;
        await empezoHace(id, 3 * 3600);
        const d = (await ana.get(`/tareas/${tarea.id}`)).body.datos;
        assert.equal(d.tiempo_invertido_segundos, 1500);
        assert.equal(d.pomodoros_completados, 1);
    });
});

describe("Eliminar o completar una tarea con el pomodoro en curso (RN-11, RF-16)", () => {
    it("eliminar → 200 con meta.pomodoro_terminado; los tiempos se conservan", async () => {
        const { id } = (await iniciar()).body.datos;
        await empezoHace(id, 720);
        const r = await ana.delete(`/tareas/${tarea.id}`);
        assert.equal(r.status, 200);
        assert.equal(r.body.mensaje, "Tarea eliminada.");
        const s = r.body.meta.pomodoro_terminado;
        assert.equal(s.id, id);
        assert.equal(s.resultado, "interrumpido");
        assert.ok(Math.abs(s.duracion_segundos - 720) <= 1);
        assert.equal((await ana.get("/pomodoros/activo")).body.datos, null);
        assert.equal(await contarSesiones(tarea.id), 1, "la sesión sigue en la base");
    });

    it("completar → 200 con meta.pomodoro_terminado; reabrir no cambia las sesiones", async () => {
        const { id } = (await iniciar()).body.datos;
        await empezoHace(id, 300);
        const r = await ana.patch(`/tareas/${tarea.id}`, { completada: true });
        assert.equal(r.status, 200);
        assert.equal(r.body.datos.completada, true);
        assert.equal(r.body.meta.pomodoro_terminado.id, id);
        const reabrir = await ana.patch(`/tareas/${tarea.id}`, { completada: false });
        assert.equal(reabrir.body.meta, undefined);
        assert.equal(await contarSesiones(tarea.id), 1);
    });

    it("editar otro campo no termina el pomodoro; sin pomodoro no hay meta", async () => {
        await iniciar();
        const r = await ana.patch(`/tareas/${tarea.id}`, { titulo: "Pagar arriendo de enero" });
        assert.equal(r.body.meta, undefined);
        const activo = (await ana.get("/pomodoros/activo")).body.datos;
        assert.equal(activo.tarea.titulo, "Pagar arriendo de enero");
        const otra = (await ana.post("/tareas", { titulo: "Sin pomodoro" })).body.datos;
        assert.equal((await ana.delete(`/tareas/${otra.id}`)).body.meta, undefined);
    });

    it("eliminar OTRA tarea no toca el pomodoro en curso", async () => {
        await iniciar();
        const otra = (await ana.post("/tareas", { titulo: "Otra" })).body.datos;
        await ana.delete(`/tareas/${otra.id}`);
        assert.ok((await ana.get("/pomodoros/activo")).body.datos);
    });

    it("eliminar e iniciar AL MISMO TIEMPO → nunca queda un pomodoro en curso en una tarea eliminada", async () => {
        const [, inicio] = await Promise.all([ana.delete(`/tareas/${tarea.id}`), iniciar()]);
        const [[{ n }]] = await pool.query(
            `SELECT COUNT(*) AS n FROM sesiones_pomodoro s JOIN tareas t ON t.id = s.tarea_id
             WHERE t.uuid = ? AND t.estado = 'inactivo' AND s.resultado = 'en_curso'`, [tarea.id]);
        assert.equal(Number(n), 0, `iniciar respondió ${inicio.status}`);
    });
});
