// cierre.test.js — Cierre ordenado con SIGTERM (helpers/cierre.js, revisión antes de la 1.0.0).
//
// Con un servidor HTTP de verdad en un puerto libre: una petición lenta en curso, conexiones
// keep-alive, la limpieza a media vuelta y el tiempo máximo. La base y process.exit se cambian
// por funciones que anotan cuándo se llamaron, para ver el ORDEN.
import { after, describe, it } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import express from "express";

const { pool } = await import("./ayudas/preparar.js");
const { prepararCierre, CIERRE_MAXIMO_MS } = await import("../src/helpers/cierre.js");
const { programarLimpiezaDemos } = await import("../src/helpers/limpieza-demos.js");

after(() => pool.end());

const esperar = (ms) => new Promise((listo) => setTimeout(listo, ms));
const RAIZ = path.join(import.meta.dirname, "..");

/** Un servidor con /rapida y /lenta (tarda `lentaMs`), escuchando en un puerto libre. */
async function servidorDePrueba({ lentaMs = 400 } = {}) {
    const app = express();
    app.get("/rapida", (req, res) => res.json({ ok: true }));
    app.get("/lenta", async (req, res) => { await esperar(lentaMs); res.json({ ok: true, lenta: true }); });
    const servidor = await new Promise((listo) => { const s = app.listen(0, "127.0.0.1", () => listo(s)); });
    return { servidor, puerto: servidor.address().port };
}

/** GET que devuelve { status, cuerpo } o { error } (código de error de la conexión). */
function pedir(puerto, ruta, agente = false) {
    return new Promise((listo) => {
        const req = http.get({ host: "127.0.0.1", port: puerto, path: ruta, agent: agente }, (res) => {
            let cuerpo = "";
            res.on("data", (d) => { cuerpo += d; });
            res.on("end", () => listo({ status: res.statusCode, cuerpo: JSON.parse(cuerpo || "null") }));
        });
        req.on("error", (error) => listo({ error: error.code }));
    });
}

/** Las piezas falsas: anotan en `pasos` lo que pasa, con el tiempo desde el inicio. */
function piezas({ limpiezaMs = null } = {}) {
    const pasos = [];
    const inicio = Date.now();
    const anotar = (paso) => pasos.push(paso);
    let salida;
    const salio = new Promise((listo) => { salida = listo; });
    return {
        pasos, salio, inicio,
        detenerLimpieza: limpiezaMs === null ? () => null
            : async () => { anotar("limpieza: deteniendo"); await esperar(limpiezaMs); anotar("limpieza: vuelta terminada"); },
        cerrarBase: async () => anotar("base cerrada"),
        salir: (codigo) => { anotar(`salir ${codigo}`); salida({ codigo, ms: Date.now() - inicio }); },
        avisar: (texto) => anotar(`aviso: ${texto}`),
    };
}

describe("Cierre ordenado (SIGTERM)", () => {
    it("deja de aceptar conexiones, termina la petición en curso y después cierra la base y sale con 0", async () => {
        const { servidor, puerto } = await servidorDePrueba({ lentaMs: 400 });
        const p = piezas();
        const cerrar = prepararCierre({ servidor, ...p });

        const enCurso = pedir(puerto, "/lenta");
        await esperar(100); // la petición lenta ya llegó
        cerrar("SIGTERM");
        await esperar(20);
        const nueva = await pedir(puerto, "/rapida");
        assert.equal(nueva.error, "ECONNREFUSED", "una conexión nueva ya no entra");

        assert.deepEqual(await enCurso, { status: 200, cuerpo: { ok: true, lenta: true } }, "la que estaba en curso se responde completa");
        const { codigo } = await p.salio;
        assert.equal(codigo, 0);
        const sinAvisos = p.pasos.filter((x) => !x.startsWith("aviso"));
        assert.deepEqual(sinAvisos, ["base cerrada", "salir 0"]);
        assert.match(p.pasos[0], /^aviso: SIGTERM recibido: cierre ordenado \(máximo 10 s\)\.$/);
    });

    it("una conexión keep-alive sin petición no hace esperar el cierre", async () => {
        const { servidor, puerto } = await servidorDePrueba();
        const agente = new http.Agent({ keepAlive: true });
        assert.equal((await pedir(puerto, "/rapida", agente)).status, 200); // la conexión queda abierta
        const p = piezas();
        prepararCierre({ servidor, ...p })("SIGTERM");
        const { codigo, ms } = await p.salio;
        assert.equal(codigo, 0);
        assert.ok(ms < 1000, `cerró en ${ms} ms`);
        agente.destroy();
    });

    it("una petición en curso por keep-alive también termina, y su conexión se cierra después", async () => {
        const { servidor, puerto } = await servidorDePrueba({ lentaMs: 300 });
        const agente = new http.Agent({ keepAlive: true });
        assert.equal((await pedir(puerto, "/rapida", agente)).status, 200);
        const enCurso = pedir(puerto, "/lenta", agente); // por la misma conexión
        await esperar(80);
        const p = piezas();
        prepararCierre({ servidor, ...p })("SIGTERM");
        assert.equal((await enCurso).status, 200);
        const { codigo, ms } = await p.salio;
        assert.equal(codigo, 0);
        assert.ok(ms < 2000, `cerró en ${ms} ms`);
        agente.destroy();
    });

    it("espera la vuelta de la limpieza que esté corriendo antes de cerrar la base", async () => {
        const { servidor } = await servidorDePrueba();
        const p = piezas({ limpiezaMs: 250 });
        prepararCierre({ servidor, ...p })("SIGTERM");
        assert.equal((await p.salio).codigo, 0);
        assert.deepEqual(p.pasos.filter((x) => !x.startsWith("aviso")),
            ["limpieza: deteniendo", "limpieza: vuelta terminada", "base cerrada", "salir 0"]);
    });

    it("la limpieza programada se detiene y su detener() espera la vuelta en curso", async () => {
        const pasos = [];
        const limpiar = async () => { pasos.push("vuelta empieza"); await esperar(200); pasos.push("vuelta termina"); };
        const detener = programarLimpiezaDemos({ activa: true, limpiar, cadaMs: 60_000 });
        await detener();
        pasos.push("detenida");
        assert.deepEqual(pasos, ["vuelta empieza", "vuelta termina", "detenida"]);
    });

    it("con algo colgado, a los X ms corta las conexiones y sale con 1, sin esperar más", async () => {
        const { servidor, puerto } = await servidorDePrueba({ lentaMs: 5000 });
        const p = piezas();
        const colgada = pedir(puerto, "/lenta");
        await esperar(80);
        prepararCierre({ servidor, ...p, maximoMs: 300 })("SIGTERM");
        const { codigo, ms } = await p.salio;
        assert.equal(codigo, 1);
        assert.ok(ms >= 290 && ms < 1500, `salió a los ${ms} ms`);
        assert.ok(p.pasos.some((x) => /pasó de 0\.3 s: se cortan las conexiones/.test(x)));
        assert.ok(!p.pasos.includes("base cerrada"), "no cierra la base a medias: el proceso sale");
        assert.equal((await colgada).error, "ECONNRESET", "la conexión colgada se corta");
        assert.equal(CIERRE_MAXIMO_MS, 10_000);
    });

    it("una segunda señal no repite el cierre", async () => {
        const { servidor } = await servidorDePrueba();
        const p = piezas();
        const cerrar = prepararCierre({ servidor, ...p });
        const primera = cerrar("SIGTERM");
        assert.equal(cerrar("SIGINT"), primera);
        await p.salio;
        assert.equal(p.pasos.filter((x) => x === "salir 0").length, 1);
        assert.equal(p.pasos.filter((x) => x.includes("recibido")).length, 1);
    });

    it("server.js atiende SIGTERM y SIGINT con el cierre ordenado", () => {
        const codigo = readFileSync(path.join(RAIZ, "src/server.js"), "utf8");
        assert.match(codigo, /const servidor = app\.listen\(/);
        assert.match(codigo, /process\.once\("SIGTERM", \(\) => cerrar\("SIGTERM"\)\)/);
        assert.match(codigo, /process\.once\("SIGINT", \(\) => cerrar\("SIGINT"\)\)/);
        assert.match(codigo, /cerrarBase: \(\) => pool\.end\(\)/);
    });

    it("el servidor real (src/server.js) cierra en orden al recibir SIGTERM y sale con 0", async () => {
        // Windows no entrega SIGTERM a otro proceso (lo mata en seco), así que el propio proceso se
        // la manda con process.emit, que llama a los mismos manejadores que la señal de verdad.
        const puerto = 41000 + Math.floor(Math.random() * 2000);
        const codigo = `
            await import(${JSON.stringify(new URL("../src/server.js", import.meta.url).href)});
            for (let i = 0; i < 50; i++) {
                try { const r = await fetch("http://127.0.0.1:${puerto}/api/v1/salud"); if (r.ok) break; } catch {}
                await new Promise((l) => setTimeout(l, 100));
            }
            process.emit("SIGTERM");`;
        const variables = { ...process.env, PORT: String(puerto), NODE_ENV: "test", DB_NAME: "task_manager_test", DEMO_ACTIVA: "false" };
        const r = await new Promise((listo) => {
            execFile(process.execPath, ["--input-type=module", "-e", codigo], { cwd: RAIZ, env: variables, timeout: 20000 },
                (error, salida, errores) => listo({ codigo: error?.code ?? 0, matado: error?.killed, salida, errores }));
        });
        assert.ok(!r.matado, "el proceso no terminó en 20 s");
        assert.equal(r.codigo, 0, r.errores);
        assert.match(r.salida, /SIGTERM recibido: cierre ordenado/);
        assert.match(r.salida, /Servidor cerrado: sin peticiones en curso y sin conexiones a la base\./);
    });
});
