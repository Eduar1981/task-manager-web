// configuracion-pomodoro.test.js — Configuración del pomodoro por HTTP (iteración 11, SDD 1.20, ADR-021).
// RF-50, RF-51, RN-07, RN-09, RN-12 (PA-15 opción A), RN-13.
//
// Lo que se prueba: la prioridad tarea > general > fábrica; «Solo esta tarea», «Todas mis
// tareas» y «Restablecer»; que un inicio que falla no deja guardada la configuración (la
// transacción); los 400 con el campo; 404, 401 y 403; el ciclo con dos tareas de ciclos
// distintos; el vencido de 50 min; y que cambiar valores no altera el pomodoro en curso.
// Para "adelantar el reloj" se mueve el `inicio` en la base de pruebas (SDD §9).
import { describe, it, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { app, pool, request, API, limpiarBase, usuarioConSesion } from "./ayudas/preparar.js";

const { posicionEnCiclo } = await import("../src/models/sesion-pomodoro.model.js");

after(() => pool.end());

// ---------- Atajos ----------

const cfg = (trabajo, descanso, largo, ciclo) =>
    ({ trabajo_minutos: trabajo, descanso_minutos: descanso, descanso_largo_minutos: largo, pomodoros_por_ciclo: ciclo });
const FABRICA = cfg(25, 5, 15, 4);
const UUID_INEXISTENTE = "00000000-0000-4000-8000-000000000000";
const MENSAJE_400 = "Revisa la configuración del pomodoro.";

const iniciar = (quien, uuid, cuerpo) => quien.post(`/tareas/${uuid}/pomodoros`, cuerpo);
const guardarEn = (quien, uuid, valores, donde) => iniciar(quien, uuid, { configuracion: valores, guardar_en: donde });
const terminar = (quien, sesion) => quien.post(`/pomodoros/${sesion.id}/terminar`);
const leerConfig = (quien, uuid) => quien.get(`/tareas/${uuid}/configuracion-pomodoro`);

const empezoHace = (uuidSesion, segundos) =>
    pool.query("UPDATE sesiones_pomodoro SET inicio = NOW() - INTERVAL ? SECOND WHERE uuid = ?", [segundos, uuidSesion]);

/** Lleva la sesión hasta su duración planeada y la termina: queda completada. */
async function completar(quien, sesion) {
    await empezoHace(sesion.id, sesion.duracion_planeada_segundos);
    return (await terminar(quien, sesion)).body.datos;
}
/** Inicia y termina enseguida (interrumpido), para dejar libre el «uno en curso». */
async function iniciarYTerminar(quien, uuid, cuerpo) {
    const r = await iniciar(quien, uuid, cuerpo);
    assert.equal(r.status, 201, JSON.stringify(r.body));
    await terminar(quien, r.body.datos);
    return r.body.datos;
}

const COLUMNAS = "pomodoro_trabajo_minutos AS trabajo_minutos, pomodoro_descanso_minutos AS descanso_minutos, "
    + "pomodoro_descanso_largo_minutos AS descanso_largo_minutos, pomodoro_ciclo AS pomodoros_por_ciclo";
const SIN_VALORES = { trabajo_minutos: null, descanso_minutos: null, descanso_largo_minutos: null, pomodoros_por_ciclo: null };
async function columnasTarea(uuid) {
    const [[fila]] = await pool.query(`SELECT ${COLUMNAS} FROM tareas WHERE uuid = ?`, [uuid]);
    return { ...fila };
}
async function columnasUsuario(quien) {
    const [[fila]] = await pool.query(`SELECT ${COLUMNAS} FROM usuarios WHERE id = ?`, [quien.usuario.id]);
    return { ...fila };
}
const contarSesiones = async (quien) => {
    const [[{ n }]] = await pool.query("SELECT COUNT(*) AS n FROM sesiones_pomodoro WHERE usuario_id = ?", [quien.usuario.id]);
    return Number(n);
};

let ana, beto, tareaA, tareaB;
beforeEach(async () => {
    await limpiarBase();
    ana = await usuarioConSesion();
    beto = await usuarioConSesion();
    tareaA = (await ana.post("/tareas", { titulo: "Pagar arriendo" })).body.datos;
    tareaB = (await ana.post("/tareas", { titulo: "Revisar contrato" })).body.datos;
});

// ---------- GET /tareas/{uuid}/configuracion-pomodoro ----------

describe("GET /tareas/{uuid}/configuracion-pomodoro (RF-50)", () => {
    it("sin valores guardados → los de fábrica, origen «fabrica», sin generales y con los límites", async () => {
        const r = await leerConfig(ana, tareaA.id);
        assert.equal(r.status, 200);
        assert.deepEqual(r.body.datos, {
            valores: FABRICA,
            origen: "fabrica",
            generales: null,
            fabrica: FABRICA,
            limites: {
                trabajo_minutos: { min: 1, max: 120 },
                descanso_minutos: { min: 1, max: 60 },
                descanso_largo_minutos: { min: 1, max: 60 },
                pomodoros_por_ciclo: { min: 2, max: 10 },
            },
        });
    });

    it("dice de dónde vienen: «usuario» con generales y «tarea» con propios (y trae los generales)", async () => {
        await iniciarYTerminar(ana, tareaA.id, { configuracion: cfg(30, 5, 15, 4), guardar_en: "todas" });
        let d = (await leerConfig(ana, tareaB.id)).body.datos;
        assert.equal(d.origen, "usuario");
        assert.deepEqual(d.valores, cfg(30, 5, 15, 4));

        await iniciarYTerminar(ana, tareaB.id, { configuracion: cfg(40, 10, 20, 3), guardar_en: "tarea" });
        d = (await leerConfig(ana, tareaB.id)).body.datos;
        assert.equal(d.origen, "tarea");
        assert.deepEqual(d.valores, cfg(40, 10, 20, 3));
        assert.deepEqual(d.generales, cfg(30, 5, 15, 4), "para el texto «Vuelve a tus valores generales»");
    });

    it("tarea de otro usuario, eliminada o inexistente → 404; sin sesión → 401; otro método → 405", async () => {
        const deBeto = (await beto.post("/tareas", { titulo: "De Beto" })).body.datos;
        await ana.delete(`/tareas/${tareaB.id}`);
        for (const uuid of [deBeto.id, tareaB.id, UUID_INEXISTENTE]) {
            const r = await leerConfig(ana, uuid);
            assert.equal(r.status, 404, uuid);
            assert.equal(r.body.mensaje, "No encontramos esa tarea.");
        }
        assert.equal((await request(app).get(`${API}/tareas/${tareaA.id}/configuracion-pomodoro`)).status, 401);
        const r405 = await ana.post(`/tareas/${tareaA.id}/configuracion-pomodoro`);
        assert.equal(r405.status, 405);
        assert.equal(r405.headers.allow, "GET");
    });
});

// ---------- Prioridad (RN-13) ----------

describe("Prioridad: tarea > general del usuario > fábrica (RN-13)", () => {
    it("la tarea con propios usa los suyos, la otra los generales y otro usuario los de fábrica", async () => {
        await iniciarYTerminar(ana, tareaA.id, { configuracion: cfg(30, 5, 15, 4), guardar_en: "todas" });
        await iniciarYTerminar(ana, tareaA.id, { configuracion: cfg(40, 10, 20, 3), guardar_en: "tarea" });

        const conPropios = await iniciarYTerminar(ana, tareaA.id);
        assert.equal(conPropios.duracion_planeada_segundos, 2400);
        assert.equal(conPropios.pomodoros_por_ciclo, 3);

        const conGenerales = await iniciarYTerminar(ana, tareaB.id);
        assert.equal(conGenerales.duracion_planeada_segundos, 1800);
        assert.equal(conGenerales.pomodoros_por_ciclo, 4);

        const deBeto = (await beto.post("/tareas", { titulo: "De Beto" })).body.datos;
        const deFabrica = await iniciarYTerminar(beto, deBeto.id);
        assert.equal(deFabrica.duracion_planeada_segundos, 1500);
    });

    it("la sesión guarda la copia de los cuatro valores (minutos × 60)", async () => {
        const s = (await guardarEn(ana, tareaA.id, cfg(40, 10, 20, 3), "tarea")).body.datos;
        const [[fila]] = await pool.query(
            `SELECT duracion_planeada_segundos AS p, descanso_planeado_segundos AS d,
                    descanso_largo_planeado_segundos AS l, pomodoros_por_ciclo AS c
             FROM sesiones_pomodoro WHERE uuid = ?`, [s.id]);
        assert.deepEqual({ ...fila }, { p: 2400, d: 600, l: 1200, c: 3 });
    });
});

// ---------- Guardar (RF-51) ----------

describe("«Solo esta tarea», «Todas mis tareas» y «Restablecer» (RF-51, ADR-021 §6 y §7)", () => {
    it("Solo esta tarea: guarda en la tarea, no toca las demás ni los generales, y queda para la próxima", async () => {
        const r = await guardarEn(ana, tareaA.id, cfg(40, 10, 20, 3), "tarea");
        assert.equal(r.status, 201);
        assert.equal(r.body.datos.duracion_planeada_segundos, 2400);
        assert.deepEqual(await columnasTarea(tareaA.id), cfg(40, 10, 20, 3));
        assert.deepEqual(await columnasTarea(tareaB.id), SIN_VALORES);
        assert.deepEqual(await columnasUsuario(ana), SIN_VALORES);

        await terminar(ana, r.body.datos);
        assert.equal((await iniciar(ana, tareaA.id)).body.datos.duracion_planeada_segundos, 2400, "sin cuerpo usa lo guardado");
    });

    it("Todas mis tareas: guarda los generales, quita los propios de ESA tarea y respeta los de las otras", async () => {
        const tareaC = (await ana.post("/tareas", { titulo: "Con propios" })).body.datos;
        await iniciarYTerminar(ana, tareaA.id, { configuracion: cfg(40, 10, 20, 3), guardar_en: "tarea" });
        await iniciarYTerminar(ana, tareaC.id, { configuracion: cfg(50, 10, 20, 5), guardar_en: "tarea" });

        const r = await guardarEn(ana, tareaA.id, cfg(30, 5, 15, 4), "todas");
        assert.equal(r.status, 201);
        assert.equal(r.body.datos.duracion_planeada_segundos, 1800, "la tarea desde la que se abrió sigue lo elegido");
        assert.deepEqual(await columnasUsuario(ana), cfg(30, 5, 15, 4));
        assert.deepEqual(await columnasTarea(tareaA.id), SIN_VALORES);
        assert.deepEqual(await columnasTarea(tareaC.id), cfg(50, 10, 20, 5), "la otra conserva sus propios");
        await terminar(ana, r.body.datos);

        assert.equal((await iniciarYTerminar(ana, tareaB.id)).duracion_planeada_segundos, 1800, "sin propios → generales");
        assert.equal((await iniciarYTerminar(ana, tareaC.id)).duracion_planeada_segundos, 3000, "con propios → los suyos");
    });

    it("Restablecer con propios y generales: la tarea queda en NULL y arranca con los generales (ejemplo de RF-51)", async () => {
        await iniciarYTerminar(ana, tareaB.id, { configuracion: cfg(30, 5, 15, 4), guardar_en: "todas" });
        await iniciarYTerminar(ana, tareaA.id, { configuracion: cfg(40, 10, 20, 3), guardar_en: "tarea" });

        const r = await iniciar(ana, tareaA.id, { restablecer: true });
        assert.equal(r.status, 201);
        assert.equal(r.body.datos.duracion_planeada_segundos, 1800);
        assert.equal(r.body.datos.pomodoros_por_ciclo, 4);
        assert.deepEqual(await columnasTarea(tareaA.id), SIN_VALORES);
        assert.deepEqual(await columnasUsuario(ana), cfg(30, 5, 15, 4), "los generales no cambian");
        assert.equal((await leerConfig(ana, tareaA.id)).body.datos.origen, "usuario");
    });

    it("Restablecer con propios y SIN generales: arranca con los de fábrica", async () => {
        await iniciarYTerminar(ana, tareaA.id, { configuracion: cfg(40, 10, 20, 3), guardar_en: "tarea" });
        const r = await iniciar(ana, tareaA.id, { restablecer: true });
        assert.equal(r.body.datos.duracion_planeada_segundos, 1500);
        assert.deepEqual(await columnasTarea(tareaA.id), SIN_VALORES);
        assert.equal((await leerConfig(ana, tareaA.id)).body.datos.origen, "fabrica");
    });
});

// ---------- La transacción ----------

describe("Si el inicio falla, no se guarda ningún cambio de configuración (transacción)", () => {
    it("409 por otro pomodoro en curso: ni «tarea», ni «todas», ni «restablecer» quedan guardados", async () => {
        await iniciarYTerminar(ana, tareaA.id, { configuracion: cfg(40, 10, 20, 3), guardar_en: "tarea" });
        const enCurso = (await iniciar(ana, tareaB.id)).body.datos;

        for (const cuerpo of [
            { configuracion: cfg(50, 10, 20, 5), guardar_en: "tarea" },
            { configuracion: cfg(50, 10, 20, 5), guardar_en: "todas" },
            { restablecer: true },
        ]) {
            const r = await iniciar(ana, tareaA.id, cuerpo);
            assert.equal(r.status, 409, JSON.stringify(cuerpo));
            assert.equal(r.body.mensaje, "Ya tienes un pomodoro en curso en «Revisar contrato».");
        }
        assert.deepEqual(await columnasTarea(tareaA.id), cfg(40, 10, 20, 3), "la tarea sigue con sus propios");
        assert.deepEqual(await columnasTarea(tareaB.id), SIN_VALORES);
        assert.deepEqual(await columnasUsuario(ana), SIN_VALORES, "los generales no se guardaron");
        assert.equal((await ana.get("/pomodoros/activo")).body.datos.id, enCurso.id);
    });

    it("409 por tarea completada: no guarda los generales", async () => {
        await ana.patch(`/tareas/${tareaA.id}`, { completada: true });
        const r = await guardarEn(ana, tareaA.id, cfg(30, 5, 15, 4), "todas");
        assert.equal(r.status, 409);
        assert.deepEqual(await columnasUsuario(ana), SIN_VALORES);
    });

    it("404 por tarea de otro usuario: no guarda nada en ninguno de los dos", async () => {
        const deBeto = (await beto.post("/tareas", { titulo: "De Beto" })).body.datos;
        const r = await guardarEn(ana, deBeto.id, cfg(30, 5, 15, 4), "todas");
        assert.equal(r.status, 404);
        assert.equal(r.body.mensaje, "No encontramos esa tarea.");
        assert.deepEqual(await columnasUsuario(ana), SIN_VALORES);
        assert.deepEqual(await columnasUsuario(beto), SIN_VALORES);
        assert.deepEqual(await columnasTarea(deBeto.id), SIN_VALORES);
        assert.equal(await contarSesiones(beto), 0);
    });
});

// ---------- Validación (400) y protección ----------

describe("Límites y configuración incompleta → 400 con el campo (RF-50)", () => {
    const casos = [
        ["trabajo_minutos", 0, "Escribe un número entero de 1 a 120."],
        ["trabajo_minutos", 121, "Escribe un número entero de 1 a 120."],
        ["trabajo_minutos", 2.5, "Escribe un número entero de 1 a 120."],
        ["trabajo_minutos", "25", "Escribe un número entero de 1 a 120."],
        ["trabajo_minutos", null, "Escribe un número entero de 1 a 120."],
        ["descanso_minutos", 0, "Escribe un número entero de 1 a 60."],
        ["descanso_minutos", 61, "Escribe un número entero de 1 a 60."],
        ["descanso_largo_minutos", 0, "Escribe un número entero de 1 a 60."],
        ["descanso_largo_minutos", 61, "Escribe un número entero de 1 a 60."],
        ["pomodoros_por_ciclo", 1, "Escribe un número entero de 2 a 10."],
        ["pomodoros_por_ciclo", 11, "Escribe un número entero de 2 a 10."],
    ];
    for (const [campo, valor, texto] of casos) {
        it(`${campo} = ${JSON.stringify(valor)} → 400 en configuracion.${campo}, sin sesión ni cambios`, async () => {
            const r = await guardarEn(ana, tareaA.id, { ...FABRICA, [campo]: valor }, "todas");
            assert.equal(r.status, 400);
            assert.equal(r.body.mensaje, MENSAJE_400);
            assert.deepEqual(r.body.errores, { [`configuracion.${campo}`]: texto });
            assert.equal(await contarSesiones(ana), 0);
            assert.deepEqual(await columnasUsuario(ana), SIN_VALORES);
        });
    }

    it("le falta un valor → 400 en ese campo («Falta este valor…»)", async () => {
        const { descanso_largo_minutos, ...incompleta } = FABRICA;
        const r = await guardarEn(ana, tareaA.id, incompleta, "tarea");
        assert.equal(r.status, 400);
        assert.deepEqual(r.body.errores, { "configuracion.descanso_largo_minutos": "Falta este valor. Escribe un número entero de 1 a 60." });
        assert.equal(await contarSesiones(ana), 0);
    });

    it("configuracion y guardar_en van juntos; guardar_en solo «tarea» o «todas»", async () => {
        const casosForma = [
            [{ configuracion: FABRICA }, "guardar_en"],
            [{ guardar_en: "tarea" }, "configuracion"],
            [{ configuracion: FABRICA, guardar_en: "otra" }, "guardar_en"],
            [{ configuracion: "25,5,15,4", guardar_en: "tarea" }, "configuracion"],
        ];
        for (const [cuerpo, campo] of casosForma) {
            const r = await iniciar(ana, tareaA.id, cuerpo);
            assert.equal(r.status, 400, JSON.stringify(cuerpo));
            assert.ok(r.body.errores[campo], `${JSON.stringify(cuerpo)} → errores.${campo}`);
        }
        assert.equal(await contarSesiones(ana), 0);
    });

    it("restablecer solo con true y sin mezclarlo con configuracion", async () => {
        for (const cuerpo of [
            { restablecer: false },
            { restablecer: "true" },
            { restablecer: true, configuracion: FABRICA, guardar_en: "tarea" },
            { restablecer: true, guardar_en: "todas" },
        ]) {
            const r = await iniciar(ana, tareaA.id, cuerpo);
            assert.equal(r.status, 400, JSON.stringify(cuerpo));
            assert.ok(r.body.errores.restablecer, JSON.stringify(cuerpo));
        }
        assert.equal(await contarSesiones(ana), 0);
    });

    it("cuerpo que no es un objeto (un arreglo) → 400", async () => {
        const r = await iniciar(ana, tareaA.id, [1, 2]);
        assert.equal(r.status, 400);
        assert.ok(r.body.errores.cuerpo);
    });
});

describe("Protección: CSRF (403) y sesión (401) con configuración", () => {
    it("sin token CSRF → 403: no inicia ni guarda la configuración", async () => {
        const r = await ana.agente.post(`${API}/tareas/${tareaA.id}/pomodoros`)
            .send({ configuracion: cfg(30, 5, 15, 4), guardar_en: "todas" });
        assert.equal(r.status, 403);
        assert.equal(await contarSesiones(ana), 0);
        assert.deepEqual(await columnasUsuario(ana), SIN_VALORES);
        assert.deepEqual(await columnasTarea(tareaA.id), SIN_VALORES);
    });

    it("sin sesión → 401 y no guarda nada", async () => {
        const r = await request(app).post(`${API}/tareas/${tareaA.id}/pomodoros`)
            .send({ configuracion: cfg(30, 5, 15, 4), guardar_en: "tarea" });
        assert.equal(r.status, 401);
        assert.deepEqual(await columnasTarea(tareaA.id), SIN_VALORES);
    });
});

// ---------- Ciclo con dos tareas de ciclos distintos (RN-12, PA-15 opción A) ----------

describe("Ciclo con dos tareas de ciclos distintos (PA-15, opción A, ADR-021 §8)", () => {
    it("la cuenta pura sigue la tabla del ADR-021 fila por fila", () => {
        const cadaCuatro = { pomodoros_por_ciclo: 4, descanso_planeado_segundos: 300, descanso_largo_planeado_segundos: 900 };
        const cadaDos = { pomodoros_por_ciclo: 2, descanso_planeado_segundos: 180, descanso_largo_planeado_segundos: 1200 };
        const completado = (base) => ({ ...base, resultado: "completado" });
        const lista = [];
        const paso = (sesion) => {
            if (sesion.resultado === "completado") lista.push(sesion);
            return posicionEnCiclo([...lista], sesion);
        };
        assert.deepEqual(paso(completado(cadaCuatro)), { numero_en_ciclo: 1, completados_en_ciclo: 1, descanso_largo: false, descanso_minutos: 5 });
        assert.deepEqual(paso(completado(cadaCuatro)), { numero_en_ciclo: 2, completados_en_ciclo: 2, descanso_largo: false, descanso_minutos: 5 });
        assert.deepEqual(paso(completado(cadaDos)), { numero_en_ciclo: 2, completados_en_ciclo: 2, descanso_largo: true, descanso_minutos: 20 },
            "3 de 2 se muestra «2 de 2», da el descanso largo de esa tarea y el contador vuelve a 0");
        assert.deepEqual(paso({ ...cadaCuatro, resultado: "interrumpido" }), { numero_en_ciclo: 1 }, "no suma ni reinicia");
        assert.deepEqual(paso(completado(cadaCuatro)), { numero_en_ciclo: 1, completados_en_ciclo: 1, descanso_largo: false, descanso_minutos: 5 });
    });

    it("con todas las sesiones en 4 da lo mismo que el conteo anterior (% 4)", () => {
        const cadaCuatro = { pomodoros_por_ciclo: 4, descanso_planeado_segundos: 300, descanso_largo_planeado_segundos: 900, resultado: "completado" };
        for (let n = 1; n <= 9; n++) {
            const r = posicionEnCiclo(Array(n).fill(cadaCuatro), cadaCuatro);
            assert.equal(r.numero_en_ciclo, ((n - 1) % 4) + 1, `completado n.º ${n}`);
            assert.equal(r.descanso_largo, n % 4 === 0);
        }
    });

    it("por HTTP: «Pagar arriendo» cada 4 y «Revisar contrato» cada 2, en el mismo día", async () => {
        // Trabajo de 1 min para que «adelantar el reloj» mueva poco el inicio.
        const deA = cfg(1, 5, 15, 4);
        const deB = cfg(1, 3, 20, 2);

        // 1. Pagar arriendo, completado: 1 de 4, corto.
        let s = (await guardarEn(ana, tareaA.id, deA, "tarea")).body.datos;
        assert.equal(s.numero_en_ciclo, 1);
        assert.equal(s.pomodoros_por_ciclo, 4);
        let fin = await completar(ana, s);
        assert.deepEqual([fin.numero_en_ciclo, fin.completados_en_ciclo, fin.descanso_largo, fin.descanso_minutos], [1, 1, false, 5]);

        // 2. Pagar arriendo, completado: 2 de 4, corto.
        s = (await iniciar(ana, tareaA.id)).body.datos;
        assert.equal(s.numero_en_ciclo, 2);
        fin = await completar(ana, s);
        assert.deepEqual([fin.numero_en_ciclo, fin.descanso_largo, fin.descanso_minutos], [2, false, 5]);

        // 3. Revisar contrato (cada 2): en curso se ve «2 de 2» (tope); completado da SU descanso largo.
        s = (await guardarEn(ana, tareaB.id, deB, "tarea")).body.datos;
        assert.deepEqual([s.numero_en_ciclo, s.pomodoros_por_ciclo], [2, 2]);
        fin = await completar(ana, s);
        assert.deepEqual([fin.numero_en_ciclo, fin.completados_en_ciclo, fin.descanso_largo, fin.descanso_minutos], [2, 2, true, 20]);

        // 4. Pagar arriendo, interrumpido: 1 de 4, sin descanso, no suma ni reinicia.
        s = (await iniciar(ana, tareaA.id)).body.datos;
        assert.equal(s.numero_en_ciclo, 1, "el contador volvió a 0");
        fin = (await terminar(ana, s)).body.datos;
        assert.equal(fin.resultado, "interrumpido");
        assert.equal(fin.descanso_minutos, undefined);

        // 5. Pagar arriendo, completado: 1 de 4, corto.
        s = (await iniciar(ana, tareaA.id)).body.datos;
        assert.equal(s.numero_en_ciclo, 1);
        fin = await completar(ana, s);
        assert.deepEqual([fin.numero_en_ciclo, fin.descanso_largo, fin.descanso_minutos], [1, false, 5]);
    });
});

// ---------- Vencido y copia de la sesión ----------

describe("Un vencido usa SU duración, y cambiar valores no altera el pomodoro en curso (RN-09, RN-13)", () => {
    it("un pomodoro de 50 min abandonado hace 3 h se cierra completado con 3000 s", async () => {
        const s = (await guardarEn(ana, tareaA.id, cfg(50, 10, 20, 4), "tarea")).body.datos;
        await empezoHace(s.id, 3 * 3600);
        const r = await ana.get("/pomodoros/activo");
        assert.equal(r.body.datos, null);
        const c = r.body.meta.cerrado;
        assert.equal(c.id, s.id);
        assert.equal(c.resultado, "completado");
        assert.equal(c.duracion_segundos, 3000);
        assert.equal(Date.parse(c.fin) - Date.parse(c.inicio), 3000 * 1000);
        assert.equal(c.descanso_minutos, 10, "el descanso de su copia");
        assert.equal((await ana.get(`/tareas/${tareaA.id}`)).body.datos.tiempo_invertido_segundos, 3000);
    });

    it("cambiar la configuración (en la base o con otro inicio que falla) no mueve el fin ni el descanso del que está en curso", async () => {
        const s = (await guardarEn(ana, tareaA.id, cfg(40, 10, 20, 3), "tarea")).body.datos;

        // Otro dispositivo cambia los valores guardados de la tarea y del usuario.
        await pool.query("UPDATE tareas SET pomodoro_trabajo_minutos = 10, pomodoro_descanso_minutos = 1, pomodoro_descanso_largo_minutos = 1, pomodoro_ciclo = 2 WHERE uuid = ?", [tareaA.id]);
        await pool.query("UPDATE usuarios SET pomodoro_trabajo_minutos = 10, pomodoro_descanso_minutos = 1, pomodoro_descanso_largo_minutos = 1, pomodoro_ciclo = 2 WHERE id = ?", [ana.usuario.id]);
        // Y otra pestaña intenta guardar e iniciar en otra tarea: 409, no se guarda.
        assert.equal((await guardarEn(ana, tareaB.id, cfg(5, 1, 1, 2), "todas")).status, 409);

        const activo = (await ana.get("/pomodoros/activo")).body.datos;
        assert.equal(activo.id, s.id);
        assert.equal(activo.fin_planeado, s.fin_planeado);
        assert.equal(activo.duracion_planeada_segundos, 2400);
        assert.equal(activo.pomodoros_por_ciclo, 3);
        assert.ok(activo.segundos_restantes > 2300);

        const fin = await completar(ana, activo);
        assert.equal(fin.duracion_segundos, 2400);
        assert.equal(fin.descanso_minutos, 10, "el descanso de la copia, no el 1 de ahora");
    });
});
