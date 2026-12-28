// exportar.test.js — Resumen y exportación de tiempos (iteración 11, paso 4).
// RF-46, RF-47, RN-09, RN-11, RNF-21, RNF-23; ADR-020 con las columnas aprobadas por Eduar
// el 2026-12-26: Fecha;Hora de inicio;Hora de fin;Minutos;Horas;Tarea;Estado de la tarea;Resultado
//
// Las pruebas del CSV leen los BYTES de la respuesta (el BOM, el «;», las comillas y el «'»),
// no un objeto ya interpretado: lo que importa es lo que Excel va a recibir.
import { describe, it, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { pool, limpiarBase, usuarioConSesion, API, request, app } from "./ayudas/preparar.js";

// RNF-23: el proceso de Node en UTC. Las horas del archivo deben seguir siendo de Colombia.
process.env.TZ = "UTC";

const { protegerFormula, campoTexto, decimalConComa, BOM } = await import("../src/helpers/csv.js");
const { centesimasDeMinuto, diezmilesimasDeHora, ENCABEZADO_CSV } = await import("../src/helpers/tiempos.js");
const { diasDelRango } = await import("../src/validators/pomodoro.validator.js");

after(() => pool.end());

// ---------- Atajos ----------

/** Lee el cuerpo como bytes (supertest no sabe interpretar text/csv). */
const comoBytes = (peticion) => peticion.buffer(true).parse((res, listo) => {
    const trozos = [];
    res.on("data", (trozo) => trozos.push(trozo));
    res.on("end", () => listo(null, Buffer.concat(trozos)));
});

/**
 * Lector de CSV mínimo con las reglas de Excel: «;» separa, las comillas dobles encierran
 * un campo (que puede tener «;», saltos de línea y "" para una comilla) y las filas terminan
 * en \r\n. Devuelve las filas como arreglos de textos crudos (sin el BOM).
 */
function leerCsv(texto) {
    const filas = [];
    let fila = [];
    let campo = "";
    let entreComillas = false;
    for (let i = 0; i < texto.length; i += 1) {
        const c = texto[i];
        if (entreComillas) {
            if (c === '"' && texto[i + 1] === '"') { campo += '"'; i += 1; }
            else if (c === '"') entreComillas = false;
            else campo += c;
        } else if (c === '"') entreComillas = true;
        else if (c === ";") { fila.push(campo); campo = ""; }
        else if (c === "\r" && texto[i + 1] === "\n") { fila.push(campo); filas.push(fila); fila = []; campo = ""; i += 1; }
        else campo += c;
    }
    assert.equal(campo + fila.join(""), "", "el archivo debe terminar en \\r\\n");
    return filas;
}

/** "6,30" → 6.3 (como lo lee Excel en español). */
const numeroConComa = (texto) => {
    assert.match(texto, /^\d+,\d+$/, `«${texto}» debe ser un número con coma decimal`);
    return Number(texto.replace(",", "."));
};

const crearTarea = async (cliente, titulo) => (await cliente.post("/tareas", { titulo })).body.datos;

/**
 * Inserta una sesión YA CERRADA. `inicio` es una fecha fija escrita en esta prueba
 * ("2026-12-21 09:00:00", hora de Colombia), nunca un dato de usuario.
 */
async function insertarCerrada(usuario, tareaUuid, { inicio, segundos = 1500, resultado = "completado" }) {
    await pool.execute(
        `INSERT INTO sesiones_pomodoro (uuid, usuario_id, tarea_id, inicio, fin, duracion_segundos, resultado)
         SELECT UUID(), ?, id, ?, ? + INTERVAL ? SECOND, ?, ? FROM tareas WHERE uuid = ?`,
        [usuario.id, inicio, inicio, segundos, segundos, resultado, tareaUuid],
    );
}

async function exportarCsv(cliente, consulta) {
    const r = await comoBytes(cliente.agente.get(`${API}/pomodoros/exportar?${consulta}`));
    assert.equal(r.status, 200, r.body.toString());
    const texto = r.body.toString("utf8");
    assert.ok(texto.startsWith(BOM));
    return { respuesta: r, filas: leerCsv(texto.slice(1)) };
}

// ---------- Piezas puras: helpers/csv.js y helpers/tiempos.js ----------

describe("Protección contra fórmulas (RNF-21, OWASP «CSV Injection»)", () => {
    it("antepone «'» a =, +, - y @ al principio", () => {
        for (const texto of ["=1+1", "+57 300", "-5 tareas", "@SUMA(A1)", '=HYPERLINK("http://x")']) {
            assert.equal(protegerFormula(texto), `'${texto}`);
        }
    });

    it("también con espacios antes del signo: «  =1+1» (pedido por Eduar)", () => {
        assert.equal(protegerFormula("  =1+1"), "'  =1+1");
        assert.equal(protegerFormula(" \u00A0+1"), "' \u00A0+1"); // con un espacio duro, también
        assert.equal(protegerFormula("\n=1+1"), "'\n=1+1");
    });

    it("también si empieza por tabulador o retorno de carro", () => {
        assert.equal(protegerFormula("\tHola"), "'\tHola");
        assert.equal(protegerFormula("\rHola"), "'\rHola");
    });

    it("no toca un texto normal, aunque tenga el signo en medio", () => {
        for (const texto of ["Diseño del logo", "a=b", "Pagar 50+50", "correo@x.com", "  Hola"]) {
            assert.equal(protegerFormula(texto), texto);
        }
    });

    it("campoTexto pone comillas y duplica las internas", () => {
        assert.equal(campoTexto('Diseño; "logo"\nversión 2'), '"Diseño; ""logo""\nversión 2"');
        assert.equal(campoTexto('=HYPERLINK("http://x")'), '"\'=HYPERLINK(""http://x"")"');
    });
});

describe("Minutos y Horas frente a los segundos exactos (pedido por Eduar)", () => {
    it("decimalConComa arma el número desde enteros", () => {
        assert.equal(decimalConComa(630, 2), "6,30");
        assert.equal(decimalConComa(2500, 2), "25,00");
        assert.equal(decimalConComa(4167, 4), "0,4167");
        assert.equal(decimalConComa(20000, 4), "2,0000");
        assert.equal(decimalConComa(5, 2), "0,05");
    });

    it("cada fila: el error es de máximo 0,3 s en Minutos y 0,18 s en Horas (de 1 s a 2 h)", () => {
        for (let s = 1; s <= 7200; s += 1) {
            assert.ok(Math.abs((centesimasDeMinuto(s) / 100) * 60 - s) <= 0.3, `${s} s en minutos`);
            assert.ok(Math.abs((diezmilesimasDeHora(s) / 10000) * 3600 - s) <= 0.18, `${s} s en horas`);
        }
    });

    it("12 pomodoros de 25 min suman 300,00 min y 5,0004 h: con 2 decimales se ve 5,00", () => {
        assert.equal(12 * centesimasDeMinuto(1500), 30000); // 300,00 min exactos
        assert.equal(12 * diezmilesimasDeHora(1500), 50004); // 5,0004 h
        assert.equal((50004 / 10000).toFixed(2), "5.00"); // con 2 decimales en Excel: 5,00, no 5,04
    });

    it("una semana real: la suma del CSV no se aleja de los segundos más de lo que permite el redondeo", () => {
        const sesiones = [1500, 1500, 378, 1500, 59, 3000, 1500, 1, 7200, 845, 1500, 1499, 1500, 61, 2700];
        const total = sesiones.reduce((a, b) => a + b, 0);
        const minutos = sesiones.reduce((a, s) => a + centesimasDeMinuto(s), 0) / 100;
        const horas = sesiones.reduce((a, s) => a + diezmilesimasDeHora(s), 0) / 10000;
        assert.ok(Math.abs(minutos * 60 - total) <= sesiones.length * 0.3);
        assert.ok(Math.abs(horas * 3600 - total) <= sesiones.length * 0.18);
        assert.equal(horas.toFixed(2), (total / 3600).toFixed(2)); // con 2 decimales, igual a la cuenta exacta
    });
});

describe("Días del rango", () => {
    it("cuenta los dos extremos, también en año bisiesto", () => {
        assert.equal(diasDelRango("2026-12-01", "2026-12-01"), 1);
        assert.equal(diasDelRango("2026-12-01", "2026-12-21"), 21);
        assert.equal(diasDelRango("2028-01-01", "2028-12-31"), 366);
    });
});

// ---------- El archivo por HTTP ----------

describe("Exportar a CSV (RF-46, RNF-21)", () => {
    let ana;
    before(async () => {
        await limpiarBase();
        ana = await usuarioConSesion();
        const logo = await crearTarea(ana, "Diseño del logo");
        await insertarCerrada(ana.usuario, logo.id, { inicio: "2026-12-21 09:00:00" });
        await insertarCerrada(ana.usuario, logo.id, { inicio: "2026-12-21 10:02:10", segundos: 378, resultado: "interrumpido" });
    });

    it("bytes: BOM EF BB BF, «;», \\r\\n, tildes en UTF-8 y el encabezado aprobado", async () => {
        const r = await comoBytes(ana.agente.get(`${API}/pomodoros/exportar?formato=csv&desde=2026-12-21&hasta=2026-12-21`));
        assert.deepEqual([...r.body.subarray(0, 3)], [0xef, 0xbb, 0xbf]);
        const texto = r.body.toString("utf8");
        assert.ok(r.body.includes(Buffer.from("Diseño", "utf8"))); // «ñ» = C3 B1
        assert.equal(texto.split("\r\n")[0], `${BOM}Fecha;Hora de inicio;Hora de fin;Minutos;Horas;Tarea;Estado de la tarea;Resultado`);
        assert.equal(texto.split("\r\n")[1], '2026-12-21;09:00:00;09:25:00;25,00;0,4167;"Diseño del logo";"Pendiente";"Completado"');
        assert.equal(texto.split("\r\n")[2], '2026-12-21;10:02:10;10:08:28;6,30;0,1050;"Diseño del logo";"Pendiente";"Interrumpido"');
        assert.ok(texto.endsWith("\r\n"));
        assert.ok(!texto.includes("\n\n"));
    });

    it("cabeceras: archivo adjunto con su nombre, CSV en UTF-8 y sin caché", async () => {
        const r = await comoBytes(ana.agente.get(`${API}/pomodoros/exportar?desde=2026-12-01&hasta=2026-12-21`));
        assert.equal(r.headers["content-type"], "text/csv; charset=utf-8");
        assert.match(r.headers["content-disposition"], /^attachment; filename="?tiempos-2026-12-01-a-2026-12-21\.csv"?$/);
        assert.equal(r.headers["cache-control"], "no-store");
    });

    it("la suma de Minutos y Horas del archivo cuadra con los segundos exactos del JSON", async () => {
        const { filas } = await exportarCsv(ana, "desde=2026-12-01&hasta=2026-12-31");
        const datos = filas.slice(1);
        const minutos = datos.reduce((a, f) => a + numeroConComa(f[3]), 0);
        const horas = datos.reduce((a, f) => a + numeroConComa(f[4]), 0);
        const json = await ana.get("/pomodoros/exportar?formato=json&desde=2026-12-01&hasta=2026-12-31");
        assert.equal(json.body.total_segundos, 1878);
        assert.ok(Math.abs(minutos * 60 - 1878) <= datos.length * 0.3);
        assert.ok(Math.abs(horas * 3600 - 1878) <= datos.length * 0.18);
    });

    it("un rango sin sesiones descarga solo el encabezado", async () => {
        const { filas } = await exportarCsv(ana, "desde=2026-11-01&hasta=2026-11-30");
        assert.deepEqual(filas, [ENCABEZADO_CSV]);
    });
});

describe("Títulos difíciles en el CSV (pedido por Eduar)", () => {
    let ana;
    const TITULOS = [
        'Diseño; "logo" de la canción',
        "Reunión con\nel cliente",
        'Comillas "dobles" y \'simples\'',
        "Árbol, ñandú y pingüino",
    ];
    before(async () => {
        await limpiarBase();
        ana = await usuarioConSesion();
        let hora = 8;
        for (const titulo of TITULOS) {
            const tarea = await crearTarea(ana, titulo);
            await insertarCerrada(ana.usuario, tarea.id, { inicio: `2026-12-21 ${String(hora).padStart(2, "0")}:00:00` });
            hora += 1;
        }
    });

    it("«;», comillas, tildes y salto de línea quedan dentro de su campo, sin correr las columnas", async () => {
        const { filas } = await exportarCsv(ana, "desde=2026-12-21&hasta=2026-12-21");
        assert.equal(filas.length, 1 + TITULOS.length);
        for (const fila of filas) assert.equal(fila.length, 8);
        assert.deepEqual(filas.slice(1).map((f) => f[5]), TITULOS);
    });

    it("en los bytes: comillas duplicadas y el salto de línea entre comillas", async () => {
        const r = await comoBytes(ana.agente.get(`${API}/pomodoros/exportar?desde=2026-12-21&hasta=2026-12-21`));
        const texto = r.body.toString("utf8");
        assert.ok(texto.includes(';"Diseño; ""logo"" de la canción";'));
        assert.ok(texto.includes(';"Reunión con\nel cliente";'));
    });
});

describe("Fórmulas en los títulos (RNF-21)", () => {
    let ana;
    before(async () => {
        await limpiarBase();
        ana = await usuarioConSesion();
        const titulos = ['=HYPERLINK("http://x")', "+57 300 000 0000", "-5 tareas", "@SUMA(A1:A9)", "  =1+1"];
        let minuto = 0;
        for (const titulo of titulos) {
            const tarea = await crearTarea(ana, titulo);
            await insertarCerrada(ana.usuario, tarea.id, { inicio: `2026-12-21 09:${String(minuto).padStart(2, "0")}:00`, segundos: 60 });
            minuto += 1;
        }
        // La API quita los espacios de los extremos del título: para tener «  =1+1» con sus
        // espacios hay que escribirlo directo en la base (como haría una importación futura).
        const conEspacios = await crearTarea(ana, "temporal");
        await pool.execute("UPDATE tareas SET titulo = ? WHERE uuid = ?", ["  =1+1", conEspacios.id]);
        await insertarCerrada(ana.usuario, conEspacios.id, { inicio: "2026-12-21 09:30:00", segundos: 60 });
    });

    it("cada título peligroso sale con «'» delante, y entre comillas", async () => {
        const r = await comoBytes(ana.agente.get(`${API}/pomodoros/exportar?desde=2026-12-21&hasta=2026-12-21`));
        const texto = r.body.toString("utf8");
        assert.ok(texto.includes(';"\'=HYPERLINK(""http://x"")";'));
        assert.ok(texto.includes(';"\'+57 300 000 0000";'));
        assert.ok(texto.includes(';"\'-5 tareas";'));
        assert.ok(texto.includes(';"\'@SUMA(A1:A9)";'));
        assert.ok(texto.includes(';"\'=1+1";')); // por la API llegó sin los espacios
        assert.ok(texto.includes(';"\'  =1+1";')); // con los espacios: también protegido
    });

    it("en ninguna fila la columna Tarea empieza por un signo de fórmula", async () => {
        const { filas } = await exportarCsv(ana, "desde=2026-12-21&hasta=2026-12-21");
        for (const fila of filas.slice(1)) assert.doesNotMatch(fila[5], /^\s*[=+\-@]/);
    });

    it("el JSON conserva el título tal cual (no lo abre una hoja de cálculo)", async () => {
        const r = await ana.get("/pomodoros/exportar?formato=json&desde=2026-12-21&hasta=2026-12-21");
        assert.ok(r.body.sesiones.some((s) => s.tarea === "  =1+1"));
        assert.ok(r.body.sesiones.some((s) => s.tarea === '=HYPERLINK("http://x")'));
    });
});

describe("Una sesión que cruza la medianoche (pedido por Eduar, RNF-23)", () => {
    let ana;
    before(async () => {
        await limpiarBase();
        ana = await usuarioConSesion();
        const tarea = await crearTarea(ana, "Cierre de mes");
        await insertarCerrada(ana.usuario, tarea.id, { inicio: "2026-12-21 23:50:00" }); // termina 00:15 del 22
    });

    it("sale con la fecha del día en que empezó y la hora de fin 00:15:00", async () => {
        const { filas } = await exportarCsv(ana, "desde=2026-12-21&hasta=2026-12-21");
        assert.deepEqual(filas[1].slice(0, 5), ["2026-12-21", "23:50:00", "00:15:00", "25,00", "0,4167"]);
    });

    it("cuenta en el rango del 21 y no en el del 22", async () => {
        const { filas } = await exportarCsv(ana, "desde=2026-12-22&hasta=2026-12-22");
        assert.equal(filas.length, 1);
    });

    it("en el JSON, el fin lleva el día siguiente", async () => {
        const r = await ana.get("/pomodoros/exportar?formato=json&desde=2026-12-21&hasta=2026-12-21");
        const [s] = r.body.sesiones;
        assert.equal(s.fecha, "2026-12-21");
        assert.equal(s.inicio, "2026-12-21T23:50:00-05:00");
        assert.equal(s.fin, "2026-12-22T00:15:00-05:00");
    });
});

describe("Qué sesiones salen (RF-46, RN-09, RN-11)", () => {
    let ana, beto;
    before(async () => {
        await limpiarBase();
        ana = await usuarioConSesion();
        beto = await usuarioConSesion();
        const pendiente = await crearTarea(ana, "Pendiente de Ana");
        const completada = await crearTarea(ana, "Completada de Ana");
        const eliminada = await crearTarea(ana, "Eliminada de Ana");
        await insertarCerrada(ana.usuario, pendiente.id, { inicio: "2026-12-20 08:00:00" });
        await insertarCerrada(ana.usuario, completada.id, { inicio: "2026-12-20 09:00:00" });
        await insertarCerrada(ana.usuario, eliminada.id, { inicio: "2026-12-20 10:00:00" });
        await ana.patch(`/tareas/${completada.id}`, { completada: true });
        await ana.delete(`/tareas/${eliminada.id}`);
        // Lo que NUNCA sale: la sesión de otro usuario, en el mismo rango.
        await insertarCerrada(beto.usuario, (await crearTarea(beto, "Tarea de Beto")).id, { inicio: "2026-12-20 11:00:00" });
    });

    it("estado de la tarea: Pendiente, Completada y Eliminada (las eliminadas conservan sus tiempos)", async () => {
        const { filas } = await exportarCsv(ana, "desde=2026-12-20&hasta=2026-12-20");
        assert.deepEqual(filas.slice(1).map((f) => [f[5], f[6]]), [
            ["Pendiente de Ana", "Pendiente"],
            ["Completada de Ana", "Completada"],
            ["Eliminada de Ana", "Eliminada"],
        ]);
        const json = await ana.get("/pomodoros/exportar?formato=json&desde=2026-12-20&hasta=2026-12-20");
        assert.deepEqual(json.body.sesiones.map((s) => s.estado_tarea), ["pendiente", "completada", "eliminada"]);
    });

    it("solo mis tiempos: nunca los de otro usuario", async () => {
        const { filas } = await exportarCsv(ana, "desde=2026-12-20&hasta=2026-12-20");
        assert.ok(filas.every((f) => f[5] !== "Tarea de Beto"));
        const deBeto = await exportarCsv(beto, "desde=2026-12-20&hasta=2026-12-20");
        assert.deepEqual(deBeto.filas.slice(1).map((f) => f[5]), ["Tarea de Beto"]);
    });

    it("no hay forma de pedir los de otro: un parámetro de usuario es un error", async () => {
        const r = await ana.get(`/pomodoros/exportar?desde=2026-12-20&hasta=2026-12-20&usuario_id=${beto.usuario.id}`);
        assert.equal(r.status, 400);
        assert.equal(r.body.errores.usuario_id, "Este parámetro no existe.");
    });

    it("cierra primero el pomodoro vencido (sale con 25 min) y nunca saca el que está en curso", async () => {
        const tarea = await crearTarea(ana, "Abandonada");
        const iniciado = await ana.post(`/tareas/${tarea.id}/pomodoros`);
        await pool.execute("UPDATE sesiones_pomodoro SET inicio = NOW() - INTERVAL 3 HOUR WHERE uuid = ?", [iniciado.body.datos.id]);
        const enCurso = await crearTarea(beto, "En curso de Beto");
        await beto.post(`/tareas/${enCurso.id}/pomodoros`);

        const { desde: mes, hasta: hoy } = (await ana.get("/pomodoros")).body.meta;
        const r = await ana.get(`/pomodoros/exportar?formato=json&desde=${mes}&hasta=${hoy}`);
        const abandonada = r.body.sesiones.find((s) => s.tarea === "Abandonada");
        assert.equal(abandonada.resultado, "completado");
        assert.equal(abandonada.duracion_segundos, 1500);
        assert.equal(abandonada.duracion_minutos, 25);
        assert.equal(abandonada.duracion_horas, 0.4167);

        await ana.post(`/tareas/${(await crearTarea(ana, "En curso de Ana")).id}/pomodoros`);
        const otra = await ana.get(`/pomodoros/exportar?formato=json&desde=${mes}&hasta=${hoy}`);
        assert.ok(otra.body.sesiones.every((s) => s.tarea !== "En curso de Ana"));
    });
});

describe("Exportar a JSON (ADR-020 §3)", () => {
    let ana;
    before(async () => {
        await limpiarBase();
        ana = await usuarioConSesion();
        const tarea = await crearTarea(ana, "Diseño del logo");
        await insertarCerrada(ana.usuario, tarea.id, { inicio: "2026-12-21 10:02:10", segundos: 378, resultado: "interrumpido" });
    });

    it("estructura, duracion_segundos exacto y minutos y horas con el redondeo del CSV", async () => {
        const r = await ana.get("/pomodoros/exportar?formato=json&desde=2026-12-01&hasta=2026-12-21");
        assert.equal(r.status, 200);
        assert.equal(r.headers["content-type"], "application/json; charset=utf-8");
        assert.match(r.headers["content-disposition"], /tiempos-2026-12-01-a-2026-12-21\.json/);
        assert.equal(r.headers["cache-control"], "no-store");
        assert.equal(r.body.ok, undefined); // un archivo, sin el sobre { ok, datos }
        assert.match(r.body.exportado_en, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}-05:00$/);
        assert.equal(r.body.desde, "2026-12-01");
        assert.equal(r.body.hasta, "2026-12-21");
        assert.equal(r.body.total_sesiones, 1);
        assert.equal(r.body.total_segundos, 378);
        const [s] = r.body.sesiones;
        assert.deepEqual(Object.keys(s), ["fecha", "inicio", "fin", "duracion_segundos", "duracion_minutos", "duracion_horas", "tarea", "tarea_id", "estado_tarea", "resultado"]);
        assert.equal(s.duracion_segundos, 378);
        assert.equal(s.duracion_minutos, 6.3);
        assert.equal(s.duracion_horas, 0.105);
        assert.equal(s.tarea, "Diseño del logo");
        assert.equal(s.resultado, "interrumpido");
    });

    it("un rango sin sesiones: la lista vacía", async () => {
        const r = await ana.get("/pomodoros/exportar?formato=json&desde=2026-11-01&hasta=2026-11-30");
        assert.equal(r.body.total_sesiones, 0);
        assert.deepEqual(r.body.sesiones, []);
    });
});

describe("Resumen del rango (RF-47)", () => {
    let ana;
    before(async () => {
        await limpiarBase();
        ana = await usuarioConSesion();
        const tarea = await crearTarea(ana, "Diseño del logo");
        for (let i = 0; i < 12; i += 1) {
            await insertarCerrada(ana.usuario, tarea.id, { inicio: `2026-12-${String(1 + i).padStart(2, "0")} 09:00:00` });
        }
    });

    it("12 sesiones de 25 min: total 12 y 18 000 s (5 h), paginadas", async () => {
        const r = await ana.get("/pomodoros?desde=2026-12-01&hasta=2026-12-21&por_pagina=5&pagina=3");
        assert.equal(r.status, 200);
        assert.deepEqual(r.body.meta, { desde: "2026-12-01", hasta: "2026-12-21", pagina: 3, por_pagina: 5, total: 12, total_paginas: 3, total_segundos: 18000 });
        assert.equal(r.body.datos.length, 2);
        const [s] = r.body.datos;
        assert.deepEqual(Object.keys(s), ["id", "tarea", "inicio", "fin", "duracion_segundos", "resultado"]);
        assert.deepEqual(s.tarea.estado, "pendiente");
    });

    it("sin fechas: del 1 del mes actual a hoy (Colombia)", async () => {
        const r = await ana.get("/pomodoros");
        assert.equal(r.status, 200);
        assert.match(r.body.meta.desde, /^\d{4}-\d{2}-01$/);
        assert.equal(r.body.meta.desde.slice(0, 7), r.body.meta.hasta.slice(0, 7));
    });

    it("POST responde 405", async () => {
        const r = await ana.post("/pomodoros", {});
        assert.equal(r.status, 405);
    });
});

describe("Errores con mensaje claro (RF-46)", () => {
    let ana;
    before(async () => {
        await limpiarBase();
        ana = await usuarioConSesion();
    });

    const CASOS = [
        ["fechas al revés", "desde=2026-12-22&hasta=2026-12-01", "hasta", "No puede ser anterior a «Desde» (2026-12-22)."],
        ["fecha que no existe", "desde=2026-02-30&hasta=2026-03-01", "desde", "Escribe una fecha real con formato AAAA-MM-DD (ej. 2026-12-01)."],
        ["otro formato de fecha", "desde=01/12/2026&hasta=2026-12-21", "desde", "Escribe una fecha real con formato AAAA-MM-DD (ej. 2026-12-01)."],
        ["solo «desde»", "desde=2026-12-01", "hasta", "Falta la fecha «Hasta». Envía desde y hasta juntos, o ninguno."],
        ["más de 366 días", "desde=2025-01-01&hasta=2026-01-02", "hasta", "El rango admite máximo 366 días (tiene 367)."],
        ["formato desconocido", "formato=xlsx&desde=2026-12-01&hasta=2026-12-21", "formato", "Elige el formato: csv (para Excel) o json."],
    ];
    for (const [nombre, consulta, campo, texto] of CASOS) {
        it(`${nombre} → 400 en JSON con el campo exacto`, async () => {
            const r = await ana.get(`/pomodoros/exportar?${consulta}`);
            assert.equal(r.status, 400);
            assert.match(r.headers["content-type"], /application\/json/);
            assert.equal(r.headers["content-disposition"], undefined); // no se descarga un archivo de error
            assert.equal(r.body.ok, false);
            assert.equal(r.body.errores[campo], texto);
        });
    }

    it("366 días sí se aceptan", async () => {
        const r = await comoBytes(ana.agente.get(`${API}/pomodoros/exportar?desde=2025-01-01&hasta=2026-01-01`));
        assert.equal(r.status, 200);
    });

    it("el resumen valida igual: fechas al revés → 400", async () => {
        const r = await ana.get("/pomodoros?desde=2026-12-22&hasta=2026-12-01");
        assert.equal(r.status, 400);
        assert.equal(r.body.mensaje, "Revisa las fechas.");
    });

    it("sesión vencida o sin sesión → 401 en JSON, no un archivo", async () => {
        for (const ruta of ["/pomodoros/exportar", "/pomodoros"]) {
            const r = await request(app).get(`${API}${ruta}?desde=2026-12-01&hasta=2026-12-21`);
            assert.equal(r.status, 401);
            assert.equal(r.body.ok, false);
            assert.equal(r.headers["content-disposition"], undefined);
        }
    });
});

describe("Zona horaria: con el proceso en UTC, las horas siguen siendo de Colombia (RNF-23)", () => {
    let ana;
    beforeEach(async () => {
        await limpiarBase();
        ana = await usuarioConSesion();
        const tarea = await crearTarea(ana, "Nocturna");
        await insertarCerrada(ana.usuario, tarea.id, { inicio: "2026-12-21 23:30:00" });
    });

    it("una sesión de las 23:30 del 21 sale como 2026-12-21;23:30:00", async () => {
        const r = await comoBytes(ana.agente.get(`${API}/pomodoros/exportar?desde=2026-12-21&hasta=2026-12-21`));
        assert.ok(r.body.toString("utf8").includes("\r\n2026-12-21;23:30:00;23:55:00;25,00;0,4167;"));
    });
});
