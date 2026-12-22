// sesion-pomodoro.test.js — Pruebas del MODELO de sesiones de pomodoro (iteración 11).
// RF-13, RF-40 a RF-44, RF-46, RF-47, RN-07 a RN-09, RN-11, RN-12, RNF-23.
//
// Prueban el modelo directo, sin HTTP: los endpoints llegan en el paso siguiente y tendrán
// su propio pomodoro.test.js. Las pruebas no esperan 25 minutos: para "adelantar el reloj"
// mueven el `inicio` de la sesión hacia atrás en la base de pruebas (SDD §9).
import { describe, it, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { pool, limpiarBase, crearUsuario } from "./ayudas/preparar.js";

// RNF-23: el proceso de Node en UTC. Nada del modelo debe depender de la zona del sistema.
process.env.TZ = "UTC";

const sesiones = await import("../src/models/sesion-pomodoro.model.js");
const tareas = await import("../src/models/tarea.model.js");
const { fechaHoraColombia } = await import("../src/helpers/fechas.js");
const { ERROR } = sesiones;

after(() => pool.end());

// ---------- Atajos ----------

const crearTarea = (usuario, titulo = "Pagar arriendo") =>
    tareas.crear(usuario.id, { titulo, descripcion: null, prioridad: "media", fecha_inicio: "2026-12-01", fecha_fin_estimada: null });

/** "Adelanta el reloj": la sesión pasa a haber empezado hace `segundos`. */
const empezoHace = (uuid, segundos) =>
    pool.query("UPDATE sesiones_pomodoro SET inicio = NOW() - INTERVAL ? SECOND WHERE uuid = ?", [segundos, uuid]);

/**
 * Inserta una sesión YA CERRADA. `inicio` es una expresión SQL fija escrita en esta prueba
 * (por ejemplo "NOW()" o "'2026-12-01 09:00:00'"), nunca un dato de usuario.
 */
async function insertarCerrada(usuario, tarea, { inicio = "NOW()", resultado = "completado", segundos = 1500 } = {}) {
    await pool.query(
        `INSERT INTO sesiones_pomodoro (uuid, usuario_id, tarea_id, inicio, fin, duracion_segundos, resultado)
         VALUES (UUID(), ?, ?, ${inicio}, ${inicio} + INTERVAL ? SECOND, ?, ?)`,
        [usuario.id, tarea.id, segundos, segundos, resultado],
    );
}

const contarEnCurso = async (usuario) => {
    const [[{ n }]] = await pool.query("SELECT COUNT(*) AS n FROM sesiones_pomodoro WHERE usuario_id = ? AND resultado = 'en_curso'", [usuario.id]);
    return Number(n);
};

/** Un usuario nuevo con una tarea pendiente, en una base limpia. */
async function preparar() {
    await limpiarBase();
    const ana = await crearUsuario();
    return { ana, tarea: await crearTarea(ana) };
}

// ---------- Iniciar (RF-40, RF-41, RN-07, RN-08) ----------

describe("Iniciar un pomodoro (RF-40, RF-41)", () => {
    let ana, tarea;
    beforeEach(async () => ({ ana, tarea } = await preparar()));

    it("crea la sesión en curso con 25 min, el reloj de la base y la tarea", async () => {
        const { sesion, error } = await sesiones.iniciar(ana.id, tarea.uuid);
        assert.equal(error, undefined);
        assert.equal(sesion.resultado, "en_curso");
        assert.equal(sesion.tarea_uuid, tarea.uuid);
        assert.equal(sesion.tarea_titulo, "Pagar arriendo");
        assert.equal(sesion.duracion_planeada_segundos, 1500);
        assert.equal(sesion.fin, null);
        assert.equal(sesion.duracion_segundos, null);
        assert.equal(sesion.fin_planeado - sesion.inicio, 1500 * 1000);
        assert.ok(sesion.segundos_restantes >= 1499 && sesion.segundos_restantes <= 1500);
        assert.ok(Math.abs(sesion.ahora - sesion.inicio) <= 1000, "inicio sale de NOW() de la base");
        assert.equal(sesion.numero_en_ciclo, 1);
    });

    it("tarea completada → TAREA_COMPLETADA y no crea nada", async () => {
        await tareas.actualizar(tarea.uuid, ana.id, { completada: true });
        assert.deepEqual(await sesiones.iniciar(ana.id, tarea.uuid), { error: ERROR.TAREA_COMPLETADA });
        assert.equal(await contarEnCurso(ana), 0);
    });

    it("tarea inexistente, eliminada o de otro usuario → TAREA_NO_EXISTE (mismo error)", async () => {
        const beto = await crearUsuario();
        const deBeto = await crearTarea(beto, "De Beto");
        const eliminada = await crearTarea(ana, "Eliminada");
        await tareas.inactivar(eliminada.uuid, ana.id);
        for (const uuid of ["00000000-0000-4000-8000-000000000000", eliminada.uuid, deBeto.uuid]) {
            assert.deepEqual(await sesiones.iniciar(ana.id, uuid), { error: ERROR.TAREA_NO_EXISTE });
        }
        assert.equal(await contarEnCurso(ana), 0);
    });

    it("con uno en curso, otro (misma tarea u otra) → YA_HAY_UNO_EN_CURSO con el título", async () => {
        await sesiones.iniciar(ana.id, tarea.uuid);
        const otra = await crearTarea(ana, "Revisar el SDD");
        for (const uuid of [tarea.uuid, otra.uuid]) {
            const r = await sesiones.iniciar(ana.id, uuid);
            assert.equal(r.error, ERROR.YA_HAY_UNO_EN_CURSO);
            assert.equal(r.enCurso.tarea_titulo, "Pagar arriendo");
        }
        assert.equal(await contarEnCurso(ana), 1);
    });

    it("dos inicios AL MISMO TIEMPO (dos pestañas) → uno solo queda en curso (RN-08)", async () => {
        const otra = await crearTarea(ana, "Otra");
        const respuestas = await Promise.all([sesiones.iniciar(ana.id, tarea.uuid), sesiones.iniciar(ana.id, otra.uuid)]);
        assert.equal(respuestas.filter((r) => r.sesion).length, 1);
        assert.equal(respuestas.filter((r) => r.error === ERROR.YA_HAY_UNO_EN_CURSO).length, 1);
        assert.equal(await contarEnCurso(ana), 1);
    });

    it("el pomodoro en curso de un usuario no bloquea a otro", async () => {
        const beto = await crearUsuario();
        await sesiones.iniciar(ana.id, tarea.uuid);
        assert.ok((await sesiones.iniciar(beto.id, (await crearTarea(beto)).uuid)).sesion);
    });

    it("un vencido se cierra antes de iniciar, así que se puede iniciar otro (RN-09)", async () => {
        const { sesion } = await sesiones.iniciar(ana.id, tarea.uuid);
        await empezoHace(sesion.uuid, 3 * 3600);
        assert.ok((await sesiones.iniciar(ana.id, tarea.uuid)).sesion);
    });
});

// ---------- Activo y cierre de vencidos (RF-42, RF-43, RN-09) ----------

describe("Pomodoro activo y cierre del vencido (RF-42, RF-43)", () => {
    let ana, tarea;
    beforeEach(async () => ({ ana, tarea } = await preparar()));

    it("sin pomodoro → activo y cerrado en null", async () => {
        assert.deepEqual(await sesiones.activo(ana.id), { activo: null, cerrado: null });
    });

    it("iniciado hace 10 min → ~900 s restantes y la hora del servidor", async () => {
        const { sesion } = await sesiones.iniciar(ana.id, tarea.uuid);
        await empezoHace(sesion.uuid, 600);
        const { activo, cerrado } = await sesiones.activo(ana.id);
        assert.equal(cerrado, null);
        assert.equal(activo.uuid, sesion.uuid);
        assert.ok(activo.segundos_restantes >= 899 && activo.segundos_restantes <= 900);
        assert.ok(activo.ahora instanceof Date);
    });

    it("iniciado hace 3 h → se cierra completado con 1500 s y fin = inicio + 25 min, una sola vez", async () => {
        const { sesion } = await sesiones.iniciar(ana.id, tarea.uuid);
        await empezoHace(sesion.uuid, 3 * 3600);
        const { activo, cerrado } = await sesiones.activo(ana.id);
        assert.equal(activo, null);
        assert.equal(cerrado.uuid, sesion.uuid);
        assert.equal(cerrado.resultado, "completado");
        assert.equal(cerrado.duracion_segundos, 1500);
        assert.equal(cerrado.fin - cerrado.inicio, 1500 * 1000);
        assert.equal(cerrado.descanso_minutos, 5);
        // La segunda consulta ya no lo informa: se avisa «terminó mientras no estabas» una vez.
        assert.deepEqual(await sesiones.activo(ana.id), { activo: null, cerrado: null });
    });

    it("dos consultas a la vez con un vencido → solo una informa el cierre", async () => {
        const { sesion } = await sesiones.iniciar(ana.id, tarea.uuid);
        await empezoHace(sesion.uuid, 3 * 3600);
        const r = await Promise.all([sesiones.activo(ana.id), sesiones.activo(ana.id)]);
        assert.equal(r.filter((x) => x.cerrado).length, 1);
    });

    it("solo cierra los del usuario: el vencido de otro sigue en curso", async () => {
        const beto = await crearUsuario();
        const { sesion } = await sesiones.iniciar(beto.id, (await crearTarea(beto)).uuid);
        await empezoHace(sesion.uuid, 3 * 3600);
        await sesiones.activo(ana.id);
        assert.equal(await contarEnCurso(beto), 1);
    });
});

// ---------- Terminar (RF-44) ----------

describe("Terminar un pomodoro (RF-44)", () => {
    let ana, tarea;
    beforeEach(async () => ({ ana, tarea } = await preparar()));

    it("a los 6 min 18 s → interrumpido con 378 s (± 1)", async () => {
        const { sesion } = await sesiones.iniciar(ana.id, tarea.uuid);
        await empezoHace(sesion.uuid, 378);
        const { sesion: cerrada } = await sesiones.terminar(ana.id, sesion.uuid);
        assert.equal(cerrada.resultado, "interrumpido");
        assert.ok(Math.abs(cerrada.duracion_segundos - 378) <= 1);
        assert.equal(cerrada.segundos_restantes, null);
        assert.equal(cerrada.descanso_minutos, undefined, "un interrumpido no da descanso");
        assert.equal(await contarEnCurso(ana), 0);
    });

    it("ya vencido y sin consultar antes → completado con 1500 s, no «ya terminado»", async () => {
        const { sesion } = await sesiones.iniciar(ana.id, tarea.uuid);
        await empezoHace(sesion.uuid, 1600);
        const { sesion: cerrada } = await sesiones.terminar(ana.id, sesion.uuid);
        assert.equal(cerrada.resultado, "completado");
        assert.equal(cerrada.duracion_segundos, 1500);
        assert.equal(cerrada.fin - cerrada.inicio, 1500 * 1000);
    });

    it("terminar dos veces → YA_TERMINADA; de otro usuario o inexistente → NO_EXISTE", async () => {
        const { sesion } = await sesiones.iniciar(ana.id, tarea.uuid);
        await sesiones.terminar(ana.id, sesion.uuid);
        assert.deepEqual(await sesiones.terminar(ana.id, sesion.uuid), { error: ERROR.YA_TERMINADA });
        const beto = await crearUsuario();
        assert.deepEqual(await sesiones.terminar(beto.id, sesion.uuid), { error: ERROR.NO_EXISTE });
        assert.deepEqual(await sesiones.terminar(ana.id, "00000000-0000-4000-8000-000000000000"), { error: ERROR.NO_EXISTE });
    });

    it("el de otro usuario no se puede terminar y sigue en curso", async () => {
        const beto = await crearUsuario();
        const { sesion } = await sesiones.iniciar(beto.id, (await crearTarea(beto)).uuid);
        assert.deepEqual(await sesiones.terminar(ana.id, sesion.uuid), { error: ERROR.NO_EXISTE });
        assert.equal(await contarEnCurso(beto), 1);
    });
});

// ---------- Ciclo del descanso largo (RN-12) ----------

describe("Ciclo de 4 para el descanso largo (RN-12)", () => {
    let ana, tarea;
    beforeEach(async () => ({ ana, tarea } = await preparar()));

    it("con 3 completados hoy, el que inicia es el 4 de 4", async () => {
        for (let i = 0; i < 3; i++) await insertarCerrada(ana, tarea);
        assert.equal((await sesiones.iniciar(ana.id, tarea.uuid)).sesion.numero_en_ciclo, 4);
    });

    it("con 4 completados hoy, el conteo vuelve a 1", async () => {
        for (let i = 0; i < 4; i++) await insertarCerrada(ana, tarea);
        assert.equal((await sesiones.iniciar(ana.id, tarea.uuid)).sesion.numero_en_ciclo, 1);
    });

    it("los interrumpidos y los de ayer no cuentan", async () => {
        await insertarCerrada(ana, tarea, { resultado: "interrumpido", segundos: 300 });
        await insertarCerrada(ana, tarea, { inicio: "NOW() - INTERVAL 1 DAY" });
        assert.equal((await sesiones.iniciar(ana.id, tarea.uuid)).sesion.numero_en_ciclo, 1);
    });

    it("completar el 4.º del día → «4 de 4» y descanso largo de 15 min; el 2.º → 5 min", async () => {
        // Día fijo en el pasado: no depende de la hora en que se corra la prueba.
        const dia = "'2026-12-01 09:00:00'";
        for (let i = 0; i < 3; i++) await insertarCerrada(ana, tarea, { inicio: `${dia} + INTERVAL ${i * 30} MINUTE` });
        await pool.query(
            `INSERT INTO sesiones_pomodoro (uuid, usuario_id, tarea_id, inicio) VALUES ('11111111-1111-4111-8111-111111111111', ?, ?, ${dia} + INTERVAL 90 MINUTE)`,
            [ana.id, tarea.id],
        );
        const { sesion } = await sesiones.terminar(ana.id, "11111111-1111-4111-8111-111111111111");
        assert.equal(sesion.completados_en_ciclo, 4);
        assert.equal(sesion.descanso_minutos, 15);

        ({ ana, tarea } = await preparar());
        await insertarCerrada(ana, tarea, { inicio: dia });
        await pool.query(
            `INSERT INTO sesiones_pomodoro (uuid, usuario_id, tarea_id, inicio) VALUES ('22222222-2222-4222-8222-222222222222', ?, ?, ${dia} + INTERVAL 30 MINUTE)`,
            [ana.id, tarea.id],
        );
        const { sesion: segunda } = await sesiones.terminar(ana.id, "22222222-2222-4222-8222-222222222222");
        assert.equal(segunda.completados_en_ciclo, 2);
        assert.equal(segunda.descanso_minutos, 5);
    });

    it("cuenta solo los completados que empezaron ANTES que esa sesión en su día", async () => {
        await insertarCerrada(ana, tarea, { inicio: "'2026-12-01 09:00:00'" });
        await insertarCerrada(ana, tarea, { inicio: "'2026-12-01 10:00:00'" });
        await pool.query(
            `INSERT INTO sesiones_pomodoro (uuid, usuario_id, tarea_id, inicio) VALUES ('44444444-4444-4444-8444-444444444444', ?, ?, '2026-12-01 08:00:00')`,
            [ana.id, tarea.id],
        );
        // Empezó a las 8:00, antes que las otras dos: es el 1.º del día, aunque se cierre después.
        const { sesion } = await sesiones.terminar(ana.id, "44444444-4444-4444-8444-444444444444");
        assert.equal(sesion.completados_en_ciclo, 1);
    });

    it("uno que empezó a las 11:50 p. m. cuenta para el día en que empezó", async () => {
        await insertarCerrada(ana, tarea, { inicio: "'2026-12-01 23:00:00'" });
        await pool.query(
            `INSERT INTO sesiones_pomodoro (uuid, usuario_id, tarea_id, inicio) VALUES ('33333333-3333-4333-8333-333333333333', ?, ?, '2026-12-01 23:50:00')`,
            [ana.id, tarea.id],
        );
        // Termina el 2 de diciembre a las 00:15, pero es el 2.º del día 1.
        const { sesion } = await sesiones.terminar(ana.id, "33333333-3333-4333-8333-333333333333");
        assert.equal(sesion.completados_en_ciclo, 2);
    });
});

// ---------- Eliminar o completar la tarea (RN-11) ----------

describe("Terminar el pomodoro de una tarea dentro de una transacción (RN-11)", () => {
    let ana, tarea;
    beforeEach(async () => ({ ana, tarea } = await preparar()));

    async function enTransaccion(trabajo, { deshacer = false } = {}) {
        const conexion = await pool.getConnection();
        try {
            await conexion.beginTransaction();
            const resultado = await trabajo(conexion);
            await (deshacer ? conexion.rollback() : conexion.commit());
            return resultado;
        } finally {
            conexion.release();
        }
    }

    it("con pomodoro en curso → lo termina y lo devuelve; los tiempos se conservan", async () => {
        const { sesion } = await sesiones.iniciar(ana.id, tarea.uuid);
        await empezoHace(sesion.uuid, 720);
        const cerrada = await enTransaccion((c) => sesiones.terminarEnCursoDeTarea(c, tarea.id, ana.id));
        assert.equal(cerrada.uuid, sesion.uuid);
        assert.equal(cerrada.resultado, "interrumpido");
        assert.ok(Math.abs(cerrada.duracion_segundos - 720) <= 1);
        await tareas.inactivar(tarea.uuid, ana.id);
        assert.equal((await sesiones.tiempoInvertido(tarea.id, ana.id)).pomodoros_interrumpidos, 1);
    });

    it("sin pomodoro en curso en esa tarea → null y no toca el de otra tarea", async () => {
        const otra = await crearTarea(ana, "Otra");
        await sesiones.iniciar(ana.id, otra.uuid);
        assert.equal(await enTransaccion((c) => sesiones.terminarEnCursoDeTarea(c, tarea.id, ana.id)), null);
        assert.equal(await contarEnCurso(ana), 1);
    });

    it("si la transacción se deshace (ROLLBACK), el pomodoro sigue en curso", async () => {
        await sesiones.iniciar(ana.id, tarea.uuid);
        await enTransaccion((c) => sesiones.terminarEnCursoDeTarea(c, tarea.id, ana.id), { deshacer: true });
        assert.equal(await contarEnCurso(ana), 1);
    });
});

// ---------- Tiempo invertido (RF-13) ----------

describe("Tiempo invertido en una tarea (RF-13)", () => {
    let ana, tarea;
    beforeEach(async () => ({ ana, tarea } = await preparar()));

    it("sin sesiones → ceros", async () => {
        assert.deepEqual(await sesiones.tiempoInvertido(tarea.id, ana.id),
            { tiempo_invertido_segundos: 0, pomodoros_completados: 0, pomodoros_interrumpidos: 0 });
    });

    it("suma solo las terminadas, de esa tarea; el en curso no suma", async () => {
        await insertarCerrada(ana, tarea);
        await insertarCerrada(ana, tarea, { resultado: "interrumpido", segundos: 378 });
        await insertarCerrada(ana, await crearTarea(ana, "Otra"));
        await sesiones.iniciar(ana.id, tarea.uuid);
        assert.deepEqual(await sesiones.tiempoInvertido(tarea.id, ana.id),
            { tiempo_invertido_segundos: 1878, pomodoros_completados: 1, pomodoros_interrumpidos: 1 });
    });

    it("un pomodoro abandonado hace 3 h ya cuenta sus 1500 s (cierra el vencido antes, RN-09)", async () => {
        const { sesion } = await sesiones.iniciar(ana.id, tarea.uuid);
        await empezoHace(sesion.uuid, 3 * 3600);
        assert.equal((await sesiones.tiempoInvertido(tarea.id, ana.id)).tiempo_invertido_segundos, 1500);
    });
});

// ---------- Resumen y exportación por rango (RF-46, RF-47, RNF-23) ----------

describe("Sesiones de un rango de días de Colombia (RF-46, RF-47, RNF-23)", () => {
    let ana, tarea;
    const rango = (desde, hasta, extra = {}) => ({ desde, hasta, pagina: 1, porPagina: 20, ...extra });

    before(async () => {
        ({ ana, tarea } = await preparar());
        await insertarCerrada(ana, tarea, { inicio: "'2026-12-01 08:00:00'" });
        await insertarCerrada(ana, tarea, { inicio: "'2026-12-21 09:00:00'", resultado: "interrumpido", segundos: 600 });
        await insertarCerrada(ana, tarea, { inicio: "'2026-12-21 23:30:00'" });
        await insertarCerrada(ana, tarea, { inicio: "'2026-12-22 00:00:00'" });
        const eliminada = await crearTarea(ana, "Tarea eliminada");
        await insertarCerrada(ana, eliminada, { inicio: "'2026-12-10 10:00:00'" });
        await tareas.inactivar(eliminada.uuid, ana.id);
        // Lo que NUNCA sale: la sesión de otro usuario y la que está en curso.
        const beto = await crearUsuario();
        await insertarCerrada(beto, await crearTarea(beto), { inicio: "'2026-12-21 10:00:00'" });
        await sesiones.iniciar(ana.id, tarea.uuid);
    });

    it("una sesión de las 23:30 del 21 sale en el rango del 21 y no en el del 22", async () => {
        const del21 = await sesiones.listar(ana.id, rango("2026-12-21", "2026-12-21"));
        assert.equal(del21.total, 2);
        assert.ok(del21.sesiones.some((s) => fechaHoraColombia(s.inicio) === "2026-12-21T23:30:00-05:00"));
        const del22 = await sesiones.listar(ana.id, rango("2026-12-22", "2026-12-22"));
        assert.deepEqual(del22.sesiones.map((s) => fechaHoraColombia(s.inicio)), ["2026-12-22T00:00:00-05:00"]);
    });

    it("total, total_segundos y orden por inicio; sin la de otro usuario ni la en curso", async () => {
        const r = await sesiones.listar(ana.id, rango("2026-12-01", "2026-12-31"));
        assert.equal(r.total, 5);
        assert.equal(r.total_segundos, 1500 * 4 + 600);
        assert.ok(r.sesiones.every((s) => s.usuario_id === ana.id && s.resultado !== "en_curso"));
        const inicios = r.sesiones.map((s) => s.inicio.getTime());
        assert.deepEqual(inicios, [...inicios].sort((a, b) => a - b));
    });

    it("pagina sin cambiar el total", async () => {
        const r = await sesiones.listar(ana.id, rango("2026-12-01", "2026-12-31", { pagina: 2, porPagina: 2 }));
        assert.equal(r.total, 5);
        assert.equal(r.sesiones.length, 2);
        assert.equal(fechaHoraColombia(r.sesiones[0].inicio), "2026-12-21T09:00:00-05:00");
    });

    it("exportar trae todas, incluida la de la tarea eliminada (RN-11)", async () => {
        const todas = await sesiones.paraExportar(ana.id, { desde: "2026-12-01", hasta: "2026-12-31" });
        assert.equal(todas.length, 5);
        assert.equal(todas.find((s) => s.tarea_titulo === "Tarea eliminada").tarea_estado, "inactivo");
    });

    for (const zona of ["UTC", "Asia/Tokyo"]) {
        it(`con el proceso en ${zona}, las horas siguen siendo de Colombia`, async () => {
            process.env.TZ = zona;
            try {
                const [s] = await sesiones.paraExportar(ana.id, { desde: "2026-12-21", hasta: "2026-12-21" });
                assert.equal(fechaHoraColombia(s.inicio), "2026-12-21T09:00:00-05:00");
                const [[{ zonaSesion, dif }]] = await pool.query(
                    "SELECT @@session.time_zone AS zonaSesion, TIMESTAMPDIFF(HOUR, UTC_TIMESTAMP(), NOW()) AS dif");
                assert.equal(zonaSesion, "-05:00");
                assert.equal(Number(dif), -5);
            } finally {
                process.env.TZ = "UTC";
            }
        });
    }
});
