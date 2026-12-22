// tareas.test.js — Crear, ver, editar, completar y eliminar (RF-10, RF-13 a RF-17, RF-20 a RF-24, RN-01, RN-03 a RN-06).
import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { pool, limpiarBase, usuarioConSesion } from "./ayudas/preparar.js";
import { hoyColombia, fechaHoraColombia } from "../src/helpers/fechas.js";

/** "2026-12-19" + n días → "AAAA-MM-DD" (sin zonas horarias: solo calendario). */
const sumarDias = (fecha, n) => new Date(Date.parse(`${fecha}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const NO_ENCONTRADA = "No encontramos esa tarea.";

let ana, beto;
before(async () => {
    await limpiarBase();
    ana = await usuarioConSesion({ nombre: "Ana Tareas", correo: "ana.tareas@correo.com" });
    beto = await usuarioConSesion({ nombre: "Beto Tareas", correo: "beto.tareas@correo.com" });
});
after(() => pool.end());

describe("Crear (RF-10, RN-03)", () => {
    it("solo con el título → 201: pendiente, prioridad media y fecha de inicio de hoy en Colombia", async () => {
        const r = await ana.post("/tareas", { titulo: "  Pagar arriendo  " });
        assert.equal(r.status, 201);
        assert.equal(r.body.mensaje, "Tarea creada.");
        const t = r.body.datos;
        assert.equal(t.titulo, "Pagar arriendo", "sin espacios a los lados");
        assert.equal(t.prioridad, "media");
        assert.equal(t.completada, false);
        assert.equal(t.completada_en, null);
        assert.equal(t.fecha_inicio, hoyColombia());
        assert.equal(t.fecha_fin_estimada, null);
        assert.equal(t.descripcion, null);
        assert.equal(t.vencida, false);
        assert.equal(t.actualizado_en, null);
        assert.match(t.id, /^[0-9a-f-]{36}$/, "se identifica por uuid, nunca por el id numérico");
    });

    it("con todos los campos → los guarda tal cual, y las fechas no se corren un día", async () => {
        const r = await ana.post("/tareas", {
            titulo: "Renovar dominio", descripcion: "Un año más.", prioridad: "alta",
            fecha_inicio: "2026-03-01", fecha_fin_estimada: "2026-03-31",
        });
        assert.equal(r.status, 201);
        assert.equal(r.body.datos.prioridad, "alta");
        assert.equal(r.body.datos.descripcion, "Un año más.");
        assert.equal(r.body.datos.fecha_inicio, "2026-03-01");
        assert.equal(r.body.datos.fecha_fin_estimada, "2026-03-31");
    });

    it("creado_en es la hora actual en Colombia (-05:00)", async () => {
        const antes = fechaHoraColombia(new Date(Date.now() - 5000));
        const { creado_en } = (await ana.post("/tareas", { titulo: "Hora" })).body.datos;
        const despues = fechaHoraColombia(new Date(Date.now() + 5000));
        assert.match(creado_en, /-05:00$/);
        assert.ok(creado_en >= antes && creado_en <= despues, `${creado_en} entre ${antes} y ${despues}`);
    });

    it("ignora los campos que el cliente no puede enviar (id, usuario_id, estado, completada)", async () => {
        const r = await ana.post("/tareas", { titulo: "Campos ajenos", id: 99, usuario_id: 1, estado: "inactivo", completada: true });
        assert.equal(r.status, 201);
        assert.equal(r.body.datos.completada, false);
        const [[fila]] = await pool.query("SELECT usuario_id, estado FROM tareas WHERE uuid = ?", [r.body.datos.id]);
        assert.equal(fila.usuario_id, ana.usuario.id);
        assert.equal(fila.estado, "activo");
    });

    it("un título con SQL se guarda como texto (consultas preparadas)", async () => {
        const malo = "'; DROP TABLE tareas; --";
        const r = await ana.post("/tareas", { titulo: malo, descripcion: 'Robert"); DELETE FROM usuarios; --' });
        assert.equal(r.status, 201);
        assert.equal(r.body.datos.titulo, malo);
        const [[{ n }]] = await pool.query("SELECT COUNT(*) AS n FROM usuarios");
        assert.ok(n >= 2, "la tabla usuarios sigue intacta");
    });
});

describe("Validación (RF-20 a RF-24)", () => {
    const casos = [
        ["título vacío", { titulo: "   " }, "titulo"],
        ["título de 151 caracteres", { titulo: "x".repeat(151) }, "titulo"],
        ["sin título", { descripcion: "x" }, "titulo"],
        ["descripción de 1001 caracteres", { titulo: "x", descripcion: "y".repeat(1001) }, "descripcion"],
        ["prioridad «urgente»", { titulo: "x", prioridad: "urgente" }, "prioridad"],
        ["fecha con formato 05/12/2026", { titulo: "x", fecha_inicio: "05/12/2026" }, "fecha_inicio"],
        ["fecha inexistente 2026-02-30", { titulo: "x", fecha_inicio: "2026-02-30" }, "fecha_inicio"],
        ["fecha de inicio null", { titulo: "x", fecha_inicio: null }, "fecha_inicio"],
        ["fecha fin anterior a la de inicio", { titulo: "x", fecha_inicio: "2026-05-10", fecha_fin_estimada: "2026-05-01" }, "fecha_fin_estimada"],
    ];
    for (const [nombre, cuerpo, campo] of casos) {
        it(`${nombre} → 400 con el error en «${campo}»`, async () => {
            const r = await ana.post("/tareas", cuerpo);
            assert.equal(r.status, 400);
            assert.equal(r.body.ok, false);
            assert.ok(r.body.errores?.[campo], JSON.stringify(r.body));
        });
    }

    it("150 caracteres sí se aceptan (el límite es inclusivo)", async () => {
        assert.equal((await ana.post("/tareas", { titulo: "x".repeat(150), descripcion: "y".repeat(1000) })).status, 201);
    });

    it("dos campos mal → 400 con los DOS, cada uno con un mensaje que dice cómo corregir (RF-24)", async () => {
        const r = await ana.post("/tareas", { titulo: "", prioridad: "urgente" });
        assert.equal(r.status, 400);
        assert.deepEqual(Object.keys(r.body.errores).sort(), ["prioridad", "titulo"]);
        for (const texto of Object.values(r.body.errores)) assert.ok(texto.length > 10, texto);
    });

    it("un cuerpo que no es un objeto JSON → 400", async () => {
        assert.equal((await ana.post("/tareas", [1, 2])).status, 400);
    });
});

describe("Ver y editar (RF-13, RF-14)", () => {
    let tarea;
    before(async () => {
        tarea = (await ana.post("/tareas", { titulo: "Revisar el SDD", descripcion: "Capítulo 6", prioridad: "baja", fecha_inicio: "2026-01-01", fecha_fin_estimada: "2026-01-05" })).body.datos;
    });

    it("ver una tarea suya → 200 con todos sus campos", async () => {
        const r = await ana.get(`/tareas/${tarea.id}`);
        assert.equal(r.status, 200);
        assert.deepEqual(Object.keys(r.body.datos).sort(),
            ["actualizado_en", "completada", "completada_en", "creado_en", "descripcion", "fecha_fin_estimada", "fecha_inicio", "id",
                // Iteración 11 (RF-13): el detalle trae el tiempo invertido.
                "pomodoros_completados", "pomodoros_interrumpidos", "prioridad", "tiempo_invertido_segundos", "titulo", "vencida"]);
    });

    it("editar cambia solo lo enviado, persiste y pone actualizado_en", async () => {
        const r = await ana.patch(`/tareas/${tarea.id}`, { titulo: "Revisar el SDD 1.14", prioridad: "alta" });
        assert.equal(r.status, 200);
        assert.equal(r.body.mensaje, "Tarea actualizada.");
        const guardada = (await ana.get(`/tareas/${tarea.id}`)).body.datos;
        assert.equal(guardada.titulo, "Revisar el SDD 1.14");
        assert.equal(guardada.prioridad, "alta");
        assert.equal(guardada.descripcion, "Capítulo 6", "lo que no se envió no cambia");
        assert.equal(guardada.fecha_fin_estimada, "2026-01-05");
        assert.ok(guardada.actualizado_en);
    });

    it("mover el inicio después del fin guardado → 400 en fecha_inicio, y nada cambia", async () => {
        const r = await ana.patch(`/tareas/${tarea.id}`, { fecha_inicio: "2026-02-01" });
        assert.equal(r.status, 400);
        assert.ok(r.body.errores.fecha_inicio);
        assert.equal((await ana.get(`/tareas/${tarea.id}`)).body.datos.fecha_inicio, "2026-01-01");
    });

    it("quitar la fecha fin (null) se guarda", async () => {
        const r = await ana.patch(`/tareas/${tarea.id}`, { fecha_fin_estimada: null });
        assert.equal(r.status, 200);
        assert.equal(r.body.datos.fecha_fin_estimada, null);
    });

    it("editar sin campos o con «completada» que no es true/false → 400", async () => {
        assert.equal((await ana.patch(`/tareas/${tarea.id}`, {})).status, 400);
        assert.equal((await ana.patch(`/tareas/${tarea.id}`, { completada: "si" })).status, 400);
    });

    it("un id que no existe → 404 «No encontramos esa tarea.»", async () => {
        const r = await ana.get("/tareas/00000000-0000-4000-8000-000000000000");
        assert.equal(r.status, 404);
        assert.equal(r.body.mensaje, NO_ENCONTRADA);
        assert.equal((await ana.patch("/tareas/no-es-un-uuid", { titulo: "z" })).status, 404);
    });
});

describe("Completar y reabrir (RF-15, RN-06)", () => {
    let tarea;
    before(async () => { tarea = (await ana.post("/tareas", { titulo: "Llamar al contador" })).body.datos; });

    it("completar → 200 «Tarea completada.» con completada_en = ahora", async () => {
        const antes = fechaHoraColombia(new Date(Date.now() - 5000));
        const r = await ana.patch(`/tareas/${tarea.id}`, { completada: true });
        assert.equal(r.status, 200);
        assert.equal(r.body.mensaje, "Tarea completada.");
        assert.equal(r.body.datos.completada, true);
        assert.ok(r.body.datos.completada_en >= antes, r.body.datos.completada_en);
        tarea = r.body.datos;
    });

    it("completar otra vez (con otro cambio) conserva la fecha de cierre original", async () => {
        await new Promise((listo) => setTimeout(listo, 1100)); // que el reloj avance al menos un segundo
        const r = await ana.patch(`/tareas/${tarea.id}`, { completada: true, titulo: "Llamar al contador ya" });
        assert.equal(r.body.datos.completada_en, tarea.completada_en);
    });

    it("reabrir → «Tarea marcada como pendiente.» y completada_en vuelve a null", async () => {
        const r = await ana.patch(`/tareas/${tarea.id}`, { completada: false });
        assert.equal(r.body.mensaje, "Tarea marcada como pendiente.");
        assert.equal(r.body.datos.completada, false);
        assert.equal(r.body.datos.completada_en, null);
    });
});

describe("Vencida (RN-05)", () => {
    const hoy = hoyColombia();
    const crear = async (datos) => (await ana.post("/tareas", { titulo: "Vencimiento", fecha_inicio: sumarDias(hoy, -10), ...datos })).body.datos;

    it("pendiente con fecha fin AYER → vencida", async () => {
        assert.equal((await crear({ fecha_fin_estimada: sumarDias(hoy, -1) })).vencida, true);
    });

    it("con fecha fin HOY todavía no está vencida", async () => {
        assert.equal((await crear({ fecha_fin_estimada: hoy })).vencida, false);
    });

    it("sin fecha fin nunca vence", async () => {
        assert.equal((await crear({})).vencida, false);
    });

    it("completada no está vencida aunque la fecha haya pasado", async () => {
        const t = await crear({ fecha_fin_estimada: sumarDias(hoy, -1) });
        assert.equal((await ana.patch(`/tareas/${t.id}`, { completada: true })).body.datos.vencida, false);
    });
});

describe("Eliminar: eliminación lógica (RF-16, RN-04)", () => {
    let tarea;
    before(async () => { tarea = (await ana.post("/tareas", { titulo: "Comprar tóner" })).body.datos; });

    it("DELETE → 200 «Tarea eliminada.»", async () => {
        const r = await ana.delete(`/tareas/${tarea.id}`);
        assert.equal(r.status, 200);
        assert.equal(r.body.mensaje, "Tarea eliminada.");
    });

    it("en la base la fila sigue existiendo, con estado 'inactivo'", async () => {
        const [[fila]] = await pool.query("SELECT estado FROM tareas WHERE uuid = ?", [tarea.id]);
        assert.equal(fila.estado, "inactivo");
    });

    it("ya no aparece en la lista ni en los conteos", async () => {
        const r = await ana.get("/tareas?buscar=tóner");
        assert.equal(r.body.meta.total, 0);
    });

    it("verla, editarla o eliminarla otra vez → 404", async () => {
        assert.equal((await ana.get(`/tareas/${tarea.id}`)).status, 404);
        assert.equal((await ana.patch(`/tareas/${tarea.id}`, { titulo: "z" })).status, 404);
        assert.equal((await ana.delete(`/tareas/${tarea.id}`)).status, 404);
    });
});

describe("Cada usuario solo ve y toca sus tareas (RF-11, RF-17, RN-01)", () => {
    let deAna;
    before(async () => { deAna = (await ana.post("/tareas", { titulo: "Secreto de Ana" })).body.datos; });

    it("Beto no la ve en su lista ni buscándola", async () => {
        const r = await beto.get("/tareas?buscar=secreto");
        assert.equal(r.status, 200);
        assert.equal(r.body.meta.total, 0);
    });

    it("Beto la ve, edita, completa o elimina → 404 con el mismo mensaje que una inexistente", async () => {
        for (const r of [
            await beto.get(`/tareas/${deAna.id}`),
            await beto.patch(`/tareas/${deAna.id}`, { titulo: "Hackeada" }),
            await beto.patch(`/tareas/${deAna.id}`, { completada: true }),
            await beto.delete(`/tareas/${deAna.id}`),
        ]) {
            assert.equal(r.status, 404);
            assert.equal(r.body.mensaje, NO_ENCONTRADA);
        }
    });

    it("la tarea de Ana quedó intacta", async () => {
        const t = (await ana.get(`/tareas/${deAna.id}`)).body.datos;
        assert.equal(t.titulo, "Secreto de Ana");
        assert.equal(t.completada, false);
    });

    it("la lista de cada uno trae solo sus tareas", async () => {
        await beto.post("/tareas", { titulo: "Secreto de Beto" });
        const titulosBeto = (await beto.get("/tareas")).body.datos.map((t) => t.titulo);
        assert.deepEqual(titulosBeto, ["Secreto de Beto"]);
        const titulosAna = (await ana.get("/tareas?por_pagina=100")).body.datos.map((t) => t.titulo);
        assert.ok(!titulosAna.includes("Secreto de Beto"));
    });
});
