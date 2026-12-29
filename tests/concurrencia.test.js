// concurrencia.test.js — Peticiones que se CRUZAN de verdad sobre los mismos datos (SDD §4.6).
//
// Dos peticiones lanzadas con Promise.all pueden cruzarse o no: depende de la suerte. Aquí el
// cruce se fuerza. La prueba abre su propia transacción y bloquea la fila que las dos peticiones
// necesitan. Lanza las peticiones y espera a verlas detenidas en la base (en PROCESSLIST).
// Después suelta el bloqueo: una pasa primero y la otra espera a que termine. Cuál gana es
// cuestión de suerte, así que cada prueba acepta los dos órdenes y comprueba lo que debe ser
// verdad en ambos.
//
// Todas las conexiones del pool tienen innodb_snapshot_isolation = ON, como en Hostinger.
// Ninguna respuesta puede ser 500.
// En PHP sería como abrir dos pestañas y pulsar «Guardar» en las dos en el mismo milisegundo,
// pero repetible.
import { describe, it, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import jwt from "jsonwebtoken";
import { app, pool, env, request, API, limpiarBase, usuarioConSesion } from "./ayudas/preparar.js";
import * as Usuario from "../src/models/usuario.model.js";
import { limpiarDemosVencidas } from "../src/helpers/limpieza-demos.js";
import { correoDemo, NOMBRE_DEMO, TAREAS_DE_EJEMPLO } from "../src/config/demo.js";

after(() => pool.end());

let ana, tarea;
beforeEach(async () => {
    await limpiarBase();
    ana = await usuarioConSesion();
    tarea = (await ana.post("/tareas", { titulo: "Pagar arriendo" })).body.datos;
});

const idDe = async (tabla, uuid) => (await pool.query(`SELECT id FROM ${tabla} WHERE uuid = ?`, [uuid]))[0][0].id;
const iniciar = (uuid = tarea.id, cuerpo) => ana.post(`/tareas/${uuid}/pomodoros`, cuerpo);
const cfg = (trabajo) => ({ trabajo_minutos: trabajo, descanso_minutos: 5, descanso_largo_minutos: 15, pomodoros_por_ciclo: 4 });

/**
 * Espera hasta ver corriendo en la base, detenidas por el bloqueo de la prueba, las consultas
 * esperadas: `{ "texto que contiene": cuántas }`. Sin el permiso PROCESS, el usuario de la app
 * solo ve sus propias conexiones, que son las de esta app.
 */
async function esperarDetenidas(esperadas) {
    const limite = Date.now() + 5000;
    for (;;) {
        const [filas] = await pool.query(
            `SELECT INFO AS texto FROM information_schema.PROCESSLIST
             WHERE ID <> CONNECTION_ID() AND COMMAND IN ('Query', 'Execute') AND INFO IS NOT NULL`);
        const faltan = Object.entries(esperadas).filter(([parte, cuantas]) =>
            filas.filter((f) => f.texto.includes(parte)).length < cuantas);
        if (faltan.length === 0) return;
        if (Date.now() > limite) throw new Error(`Después de 5 s no esperaban: ${faltan.map(([p, c]) => `${c} × «${p}»`).join(", ")}`);
        await new Promise((listo) => setTimeout(listo, 20));
    }
}

/**
 * Bloquea con `sqlBloqueo` desde una conexión propia y lanza las `peticiones` EN ORDEN: cada una
 * sale cuando la anterior ya está detenida en la base (`detenida`: un texto de su consulta). Así,
 * al soltar el bloqueo, MariaDB atiende primero a la primera. Devuelve las respuestas por nombre.
 * Ninguna puede ser 500.
 */
async function cruzar({ sqlBloqueo, params, peticiones, soltar = "commit" }) {
    const bloqueo = await pool.getConnection();
    try {
        await bloqueo.beginTransaction();
        await bloqueo.query(sqlBloqueo, params);
        const enCamino = [];
        const lanzadas = {};
        for (const { hacer, detenida } of peticiones) {
            // .then() la envía ya: supertest no envía la petición hasta que alguien la espera.
            enCamino.push(hacer().then((respuesta) => respuesta));
            lanzadas[detenida] = (lanzadas[detenida] ?? 0) + 1;
            await esperarDetenidas({ ...lanzadas });
        }
        await bloqueo[soltar]();
        const respuestas = await Promise.all(enCamino);
        for (const r of respuestas) assert.notEqual(r.status, 500, `una petición respondió 500: ${r.text}`);
        return Object.fromEntries(peticiones.map((p, i) => [p.nombre, respuestas[i]]));
    } finally {
        await bloqueo.rollback().catch(() => {});
        bloqueo.release();
    }
}
const BLOQUEAR_TAREA = "SELECT id FROM tareas WHERE id = ? FOR UPDATE";
const estados = (respuestas) => Object.values(respuestas).map((r) => r.status).sort().join(",");
/** Las dos maneras de ordenar dos peticiones. */
const ordenes = (a, b) => [[a, b], [b, a]];

describe("Concurrencia forzada (SDD §4.6), con innodb_snapshot_isolation = ON", () => {
    it("las conexiones de la app tienen la variable en ON", async () => {
        const [[f]] = await pool.query("SELECT @@session.innodb_snapshot_isolation AS v");
        assert.equal(Number(f.v), 1);
    });

    it("completar la misma tarea dos veces a la vez → las dos 200, con la misma fecha de cierre", async () => {
        const id = await idDe("tareas", tarea.id);
        const completar = () => ana.patch(`/tareas/${tarea.id}`, { completada: true });
        const r = await cruzar({
            sqlBloqueo: BLOQUEAR_TAREA, params: [id],
            peticiones: [{ nombre: "una", hacer: completar, detenida: "FOR UPDATE" }, { nombre: "otra", hacer: completar, detenida: "FOR UPDATE" }],
        });
        assert.equal(estados(r), "200,200");
        assert.equal(r.una.body.datos.completada_en, r.otra.body.datos.completada_en, "la segunda no cambia la fecha de cierre");
        const [[fila]] = await pool.query("SELECT completada FROM tareas WHERE id = ?", [id]);
        assert.equal(fila.completada, 1);
    });

    it("eliminar la misma tarea dos veces a la vez → la primera 200 y la segunda 404", async () => {
        const id = await idDe("tareas", tarea.id);
        const eliminar = () => ana.delete(`/tareas/${tarea.id}`);
        const r = await cruzar({
            sqlBloqueo: BLOQUEAR_TAREA, params: [id],
            peticiones: [{ nombre: "primera", hacer: eliminar, detenida: "FOR UPDATE" }, { nombre: "segunda", hacer: eliminar, detenida: "FOR UPDATE" }],
        });
        assert.equal(estados(r), "200,404");
        assert.equal((await ana.get(`/tareas/${tarea.id}`)).status, 404);
    });

    for (const orden of ordenes("completar", "iniciar")) {
        it(`completar e iniciar un pomodoro en la misma tarea, primero ${orden[0]} → nunca queda uno en curso en una tarea completada`, async (t) => {
            const id = await idDe("tareas", tarea.id);
            const acciones = {
                completar: { nombre: "completar", hacer: () => ana.patch(`/tareas/${tarea.id}`, { completada: true }), detenida: "FOR UPDATE" },
                iniciar: { nombre: "iniciar", hacer: () => iniciar(), detenida: "FOR UPDATE" },
            };
            const r = await cruzar({ sqlBloqueo: BLOQUEAR_TAREA, params: [id], peticiones: orden.map((n) => acciones[n]) });
            t.diagnostic(`ganó: ${r.iniciar.status === 201 ? "iniciar" : "completar"}`);
            assert.equal(r.completar.status, 200);
            if (r.iniciar.status === 201) {
                // Inició primero: completar lo terminó en su misma transacción (RN-11).
                assert.equal(r.completar.body.meta?.pomodoro_terminado?.id, r.iniciar.body.datos.id);
            } else {
                // Completó primero: iniciar ve la tarea ya completada.
                assert.equal(r.iniciar.status, 409);
                assert.equal(r.iniciar.body.mensaje, "Esta tarea ya está completada. Reábrela para trabajar en ella.");
            }
            const [[{ n }]] = await pool.query("SELECT COUNT(*) AS n FROM sesiones_pomodoro WHERE tarea_id = ? AND resultado = 'en_curso'", [id]);
            assert.equal(Number(n), 0);
        });
    }

    // Terminar sigue el orden «primero la tarea, después la sesión», como completar y eliminar (SDD §4.6).
    // El bloqueo de la prueba es la fila de la SESIÓN, el mismo que antes producía el interbloqueo:
    // el primero en llegar se queda con la tarea y espera la sesión; el segundo espera la tarea.
    const DETENIDA = {
        terminar: { conTarea: "resultado = 'en_curso' FOR UPDATE", esperaTarea: "FROM tareas WHERE id =" },
        tarea: { conTarea: "resultado = 'en_curso' AND estado = 'activo' FOR UPDATE", esperaTarea: "FROM tareas WHERE uuid =" },
    };
    const logDeHoy = () => new URL(`../storage/logs/errores-${new Date(Date.now() - 5 * 3600_000).toISOString().slice(0, 10)}.log`, import.meta.url);
    const leerLog = () => { try { return readFileSync(logDeHoy(), "utf8"); } catch { return ""; } };

    for (const accion of ["completar", "eliminar"]) {
        for (const orden of ordenes("terminar", accion)) {
            it(`terminar el pomodoro y ${accion} su tarea, primero ${orden[0]} → se cierra una sola vez, sin interbloqueo`, async () => {
                const sesion = (await iniciar()).body.datos;
                const idSesion = await idDe("sesiones_pomodoro", sesion.id);
                const logAntes = leerLog().length;
                const terminarPrimero = orden[0] === "terminar";
                const acciones = {
                    terminar: { nombre: "terminar", hacer: () => ana.post(`/pomodoros/${sesion.id}/terminar`),
                        detenida: terminarPrimero ? DETENIDA.terminar.conTarea : DETENIDA.terminar.esperaTarea },
                    [accion]: { nombre: accion,
                        hacer: accion === "completar" ? () => ana.patch(`/tareas/${tarea.id}`, { completada: true }) : () => ana.delete(`/tareas/${tarea.id}`),
                        detenida: terminarPrimero ? DETENIDA.tarea.esperaTarea : DETENIDA.tarea.conTarea },
                };
                const r = await cruzar({
                    sqlBloqueo: "SELECT id FROM sesiones_pomodoro WHERE id = ? FOR UPDATE", params: [idSesion], peticiones: orden.map((n) => acciones[n]),
                });
                assert.equal(r[accion].status, 200);
                if (terminarPrimero) {
                    // Terminar la cerró; completar o eliminar encuentran la sesión ya cerrada.
                    assert.equal(r.terminar.status, 200);
                    assert.equal(r.terminar.body.datos.resultado, "interrumpido");
                    assert.equal(r[accion].body.meta?.pomodoro_terminado ?? null, null);
                } else {
                    // Completar o eliminar la cerró (RN-11); terminar responde lo mismo que siempre.
                    assert.equal(r[accion].body.meta?.pomodoro_terminado?.id, sesion.id);
                    assert.equal(r.terminar.status, 409);
                    assert.equal(r.terminar.body.mensaje, "Este pomodoro ya terminó.");
                }
                const [[s]] = await pool.query("SELECT resultado, fin FROM sesiones_pomodoro WHERE id = ?", [idSesion]);
                assert.equal(s.resultado, "interrumpido");
                assert.ok(s.fin);
                assert.doesNotMatch(leerLog().slice(logAntes), /Deadlock|Record has changed/, "hubo un 1213 o un 1020");
            });
        }
    }

    // cerrarVencidos (RN-09) también bloquea primero la tarea y después la sesión (SDD §4.6). Lo
    // llaman GET /pomodoros/activo e iniciar, entre otros. El bloqueo de la prueba es la sesión.
    const DETENIDA_VENCIDO = { conTarea: "SECOND <= NOW() FOR UPDATE", esperaTarea: "FROM tareas WHERE id =" };
    for (const quien of ["activo", "iniciar otra tarea"]) {
        for (const accion of ["completar", "eliminar"]) {
            for (const orden of ordenes("vencido", accion)) {
                it(`pomodoro vencido: ${quien} y ${accion} su tarea, primero ${orden[0] === "vencido" ? quien : accion} → se cierra una sola vez, sin interbloqueo`, async () => {
                    const sesion = (await iniciar()).body.datos;
                    const idSesion = await idDe("sesiones_pomodoro", sesion.id);
                    await pool.query("UPDATE sesiones_pomodoro SET inicio = NOW() - INTERVAL 3 HOUR WHERE id = ?", [idSesion]);
                    const otra = (await ana.post("/tareas", { titulo: "Revisar el presupuesto del mes" })).body.datos;
                    const logAntes = leerLog().length;
                    const vencidoPrimero = orden[0] === "vencido";
                    const acciones = {
                        vencido: { nombre: "vencido", hacer: quien === "activo" ? () => ana.get("/pomodoros/activo") : () => iniciar(otra.id),
                            detenida: vencidoPrimero ? DETENIDA_VENCIDO.conTarea : DETENIDA_VENCIDO.esperaTarea },
                        [accion]: { nombre: accion,
                            hacer: accion === "completar" ? () => ana.patch(`/tareas/${tarea.id}`, { completada: true }) : () => ana.delete(`/tareas/${tarea.id}`),
                            detenida: vencidoPrimero ? DETENIDA.tarea.esperaTarea : DETENIDA.tarea.conTarea },
                    };
                    const r = await cruzar({
                        sqlBloqueo: "SELECT id FROM sesiones_pomodoro WHERE id = ? FOR UPDATE", params: [idSesion], peticiones: orden.map((n) => acciones[n]),
                    });
                    assert.equal(r[accion].status, 200);
                    // Quien llega segundo encuentra la sesión ya cerrada: no es un error, sigue normal.
                    if (vencidoPrimero) {
                        assert.equal(r[accion].body.meta?.pomodoro_terminado ?? null, null);
                    } else {
                        assert.equal(r[accion].body.meta?.pomodoro_terminado?.id, sesion.id);
                    }
                    if (quien === "activo") {
                        assert.equal(r.vencido.status, 200);
                        assert.equal(r.vencido.body.datos, null);
                        assert.equal(r.vencido.body.meta?.cerrado?.id ?? null, vencidoPrimero ? sesion.id : null);
                    } else {
                        assert.equal(r.vencido.status, 201, `iniciar otra tarea: ${r.vencido.text}`);
                    }
                    // Cerrado como vencido (RN-09): completado con su duración planeada, lo cierre quien lo cierre.
                    const [[s]] = await pool.query("SELECT resultado, duracion_segundos FROM sesiones_pomodoro WHERE id = ?", [idSesion]);
                    assert.equal(s.resultado, "completado");
                    assert.equal(s.duracion_segundos, 1500);
                    assert.doesNotMatch(leerLog().slice(logAntes), /Deadlock|Record has changed/, "hubo un 1213 o un 1020");
                });
            }
        }
    }

    it("sin pomodoro vencido, GET /pomodoros/activo no bloquea nada: responde aunque la tarea y la sesión estén bloqueadas", async () => {
        const sesion = (await iniciar()).body.datos;
        const idSesion = await idDe("sesiones_pomodoro", sesion.id);
        const idTarea = await idDe("tareas", tarea.id);
        const bloqueo = await pool.getConnection();
        try {
            await bloqueo.beginTransaction();
            await bloqueo.query("SELECT id FROM tareas WHERE id = ? FOR UPDATE", [idTarea]);
            await bloqueo.query("SELECT id FROM sesiones_pomodoro WHERE id = ? FOR UPDATE", [idSesion]);
            const r = await ana.get("/pomodoros/activo"); // si esperara un bloqueo, no respondería hasta el ROLLBACK
            assert.equal(r.status, 200);
            assert.equal(r.body.datos.id, sesion.id);
        } finally {
            await bloqueo.rollback();
            bloqueo.release();
        }
    });

    for (const orden of ordenes("guardando", "simple")) {
        it(`iniciar guardando la configuración general e iniciar otra tarea, primero ${orden[0] === "guardando" ? "el que guarda" : "el otro"} → si pierde el que guardaba, no se guarda nada`, async (t) => {
            const otra = (await ana.post("/tareas", { titulo: "Revisar el presupuesto del mes" })).body.datos;
            const [[{ id: usuarioId }]] = await pool.query("SELECT id FROM usuarios WHERE correo = ?", [ana.usuario.correo]);
            const acciones = {
                guardando: { nombre: "guardando", hacer: () => iniciar(tarea.id, { configuracion: cfg(40), guardar_en: "todas" }), detenida: "UPDATE usuarios SET" },
                simple: { nombre: "simple", hacer: () => iniciar(otra.id), detenida: "INSERT INTO sesiones_pomodoro" },
            };
            const r = await cruzar({
                sqlBloqueo: "SELECT id FROM usuarios WHERE id = ? FOR UPDATE", params: [usuarioId], peticiones: orden.map((n) => acciones[n]),
            });
            assert.equal(estados(r), "201,409");
            t.diagnostic(`ganó: ${r.guardando.status === 201 ? "el que guardaba" : "el otro inicio"}`);
            const [[u]] = await pool.query("SELECT pomodoro_trabajo_minutos AS trabajo FROM usuarios WHERE id = ?", [usuarioId]);
            if (r.guardando.status === 201) {
                assert.equal(u.trabajo, 40);
                assert.equal(r.guardando.body.datos.duracion_planeada_segundos, 2400);
                assert.equal(r.simple.body.mensaje, "Ya tienes un pomodoro en curso en «Pagar arriendo».");
            } else {
                assert.equal(u.trabajo, null, "el inicio que perdió no deja la configuración guardada (ROLLBACK)");
                assert.equal(r.simple.body.datos.duracion_planeada_segundos, 1500);
                assert.equal(r.guardando.body.mensaje, "Ya tienes un pomodoro en curso en «Revisar el presupuesto del mes».");
            }
            const [[{ n }]] = await pool.query("SELECT COUNT(*) AS n FROM sesiones_pomodoro WHERE usuario_id = ? AND resultado = 'en_curso'", [usuarioId]);
            assert.equal(Number(n), 1);
        });
    }

    const registro = (correo) => () => request(app).post(`${API}/auth/registro`)
        .send({ nombre: "Carla Ficticia", correo, password: "Clave-de-prueba-1" });
    const cuentasCon = async (correo) => Number((await pool.query("SELECT COUNT(*) AS n FROM usuarios WHERE correo = ?", [correo]))[0][0].n);

    it("registrarse dos veces con el mismo correo a la vez → la primera 201 y la segunda 409 con el mensaje del correo", async () => {
        const correo = "carla.simultanea@prueba.invalid";
        // El bloqueo: FOR UPDATE de un correo que no existe bloquea su «hueco» en el índice UNIQUE.
        // Las dos peticiones ya pasaron existeCorreo() y esperan en su INSERT. Al soltarlo, una
        // inserta y la otra choca con ella: 1062 → 409, como dos registros reales a la vez.
        const r = await cruzar({
            sqlBloqueo: "SELECT id FROM usuarios WHERE correo = ? FOR UPDATE", params: [correo],
            peticiones: [{ nombre: "primera", hacer: registro(correo), detenida: "INSERT INTO usuarios" },
                { nombre: "segunda", hacer: registro(correo), detenida: "INSERT INTO usuarios" }],
        });
        assert.equal(estados(r), "201,409");
        const perdio = Object.values(r).find((x) => x.status === 409);
        assert.equal(perdio.body.errores.correo, "Ya existe una cuenta con este correo. Inicia sesión o usa otro correo.");
        assert.equal(await cuentasCon(correo), 1);
    });

    it("si además una tercera inserción del mismo correo se deshace, la base elige una víctima (1213) → 409, nunca 500", async (t) => {
        const correo = "dario.simultaneo@prueba.invalid";
        // Tres a la vez: la prueba guarda el correo sin confirmar y después lo deshace. Las dos
        // peticiones esperaban con un bloqueo compartido sobre esa fila, y las dos quieren
        // insertar: se esperan una a la otra. MariaDB deshace una (1213) y la otra crea la cuenta.
        const r = await cruzar({
            sqlBloqueo: "INSERT INTO usuarios (uuid, nombre, correo, password_hash) VALUES (UUID(), 'Bloqueo', ?, 'x')", params: [correo],
            peticiones: [{ nombre: "primera", hacer: registro(correo), detenida: "INSERT INTO usuarios" },
                { nombre: "segunda", hacer: registro(correo), detenida: "INSERT INTO usuarios" }],
            soltar: "rollback",
        });
        assert.equal(estados(r), "201,409");
        const perdio = Object.values(r).find((x) => x.status === 409);
        t.diagnostic(`el que perdió: ${perdio.body.mensaje}`);
        assert.ok(["Otra operación cambió estos datos al mismo tiempo. Intenta de nuevo.", "Revisa los datos marcados."].includes(perdio.body.mensaje),
            perdio.body.mensaje);
        assert.equal(await cuentasCon(correo), 1);
    });
});

// ---------- Limpieza de las demos vencidas (iteración 9, paso 4, ADR-022) ----------
//
// La limpieza corre en su propia transacción mientras la demo vencida sigue enviando peticiones
// (una pestaña abierta). La prueba la detiene a mitad de camino con un bloqueo y, mientras espera,
// la demo y una cuenta real hacen peticiones. Nada puede quedar a medias ni responder 500.
describe("Limpieza de demos mientras la demo vencida envía peticiones (ADR-022)", () => {
    const puntos = [
        // Bloqueo exclusivo de un pomodoro de la demo: la limpieza espera en su PRIMER DELETE.
        { donde: "en el primer DELETE (pomodoros)", sql: "SELECT id FROM sesiones_pomodoro WHERE usuario_id = ? FOR UPDATE", detenida: "STRAIGHT_JOIN sesiones_pomodoro" },
        // Bloqueo COMPARTIDO de la cuenta: los JOIN de la limpieza también leen con bloqueo
        // compartido y pasan, así que ya borró (sin confirmar) pomodoros y tareas, y espera en el ÚLTIMO.
        { donde: "en el último DELETE (la cuenta)", sql: "SELECT id FROM usuarios WHERE id = ? LOCK IN SHARE MODE", detenida: "DELETE FROM usuarios" },
    ];

    for (const { donde, sql, detenida } of puntos) {
        it(`detenida ${donde}: la demo recibe 401 sin esperar, la cuenta real sigue, y al final no queda nada de la demo`, async () => {
            const demo = await Usuario.crearDemo({ nombre: NOMBRE_DEMO, correo: correoDemo(), passwordHash: "x", segundos: 7200, tareas: TAREAS_DE_EJEMPLO });
            await pool.query("UPDATE usuarios SET vence_en = NOW() - INTERVAL 10 MINUTE WHERE id = ?", [demo.id]);
            // La cookie que la demo todavía tiene en su navegador: el JWT sigue vigente.
            const cookie = `token=${jwt.sign({ sub: demo.uuid }, env.sesion.secreto, { algorithm: "HS256", expiresIn: 3600 })}`;
            const comoLaDemo = () => Promise.all([
                request(app).get(`${API}/auth/me`).set("Cookie", cookie),
                request(app).get(`${API}/tareas`).set("Cookie", cookie),
                request(app).get(`${API}/pomodoros/activo`).set("Cookie", cookie),
                request(app).post(`${API}/tareas`).set("Cookie", cookie).send({ titulo: "Una más" }),
            ]);

            const bloqueo = await pool.getConnection();
            let limpieza, deAna;
            try {
                await bloqueo.beginTransaction();
                await bloqueo.query(sql, [demo.id]);
                limpieza = limpiarDemosVencidas();
                await esperarDetenidas({ [detenida]: 1 });

                // La limpieza está a mitad de su transacción. La demo no la espera: lee lo confirmado.
                const durante = await comoLaDemo();
                for (const r of durante) {
                    assert.equal(r.status, 401, r.text);
                    assert.equal(r.body.mensaje, "La demo terminó. Puedes empezar otra desde la página de inicio.");
                }
                // La cuenta real trabaja al mismo tiempo (puede esperar un instante a la limpieza).
                deAna = Promise.all([ana.post("/tareas", { titulo: "Mientras tanto" }), iniciar()]);
                await bloqueo.commit();
            } finally {
                await bloqueo.rollback().catch(() => {});
                bloqueo.release();
            }

            const borrado = await limpieza;
            assert.deepEqual([borrado.usuarios, borrado.tareas, borrado.sesiones], [1, 8, 5], JSON.stringify(borrado));
            const [nueva, pomodoro] = await deAna;
            assert.equal(nueva.status, 201, nueva.text);
            assert.equal(pomodoro.status, 201, pomodoro.text);

            // Después: la cuenta ya no existe y su cookie no sirve; log_accesos conserva lo que pasó.
            for (const r of await comoLaDemo()) {
                assert.equal(r.status, 401, r.text);
                assert.equal(r.body.mensaje, "Tu sesión no es válida. Inicia sesión de nuevo.");
            }
            const contar = async (tabla, columna) => Number((await pool.query(`SELECT COUNT(*) AS n FROM ${tabla} WHERE ${columna} = ?`, [demo.id]))[0][0].n);
            assert.deepEqual([await contar("usuarios", "id"), await contar("tareas", "usuario_id"), await contar("sesiones_pomodoro", "usuario_id")], [0, 0, 0]);
            assert.ok(await contar("log_accesos", "usuario_id") >= 4, "log_accesos no se borra");
            assert.equal((await ana.get("/tareas")).body.datos.length, 2);
        });
    }
});
