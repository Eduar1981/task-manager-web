// errores.test.js — Respuestas de error: JSON para programas, páginas para personas, nunca detalles técnicos
// (RNF-07, ADR-016, P-08), y la salud del servicio.
import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { app, pool, request, API, limpiarBase, usuarioConSesion } from "./ayudas/preparar.js";
import { manejarErrores } from "../src/middlewares/manejar-errores.js";

const http = () => request(app);
const NAVEGADOR = "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8";
const esJson = (r) => /application\/json/.test(r.headers["content-type"]);
const esHtml = (r) => /text\/html/.test(r.headers["content-type"]);

let ana;
before(async () => {
    await limpiarBase();
    ana = await usuarioConSesion({ correo: "ana.errores@correo.com" });
});
after(() => pool.end());

describe("Salud del servicio", () => {
    it("GET /api/v1/salud → 200 «en_linea» con la versión de package.json", async () => {
        const r = await http().get(`${API}/salud`);
        assert.equal(r.status, 200);
        assert.equal(r.body.datos.estado, "en_linea");
        assert.match(r.body.datos.version, /^\d+\.\d+\.\d+$/);
    });

    it("POST /api/v1/salud → 405 con la cabecera Allow", async () => {
        const r = await http().post(`${API}/salud`);
        assert.equal(r.status, 405);
        assert.ok(r.headers.allow);
    });
});

describe("Rutas que no existen (ADR-016)", () => {
    it("una página que no existe → 404 en HTML «No encontramos esta página», con CSP", async () => {
        for (const ruta of ["/no-existe", "/a/b/c"]) {
            const r = await http().get(ruta);
            assert.equal(r.status, 404);
            assert.ok(esHtml(r));
            assert.match(r.text, /No encontramos esta página/);
            assert.ok(r.headers["content-security-policy"]);
        }
    });

    it("una ruta de la API que no existe → 404 en JSON para un programa (curl, fetch)", async () => {
        for (const ruta of [`${API}/nada`, "/api/tareas", "/api"]) {
            const r = await http().get(ruta).set("Accept", "application/json");
            assert.equal(r.status, 404, ruta);
            assert.ok(esJson(r), ruta);
            assert.equal(r.body.ok, false);
        }
    });

    it("…y en HTML si la abre una persona en el navegador", async () => {
        const r = await http().get(`${API}/nada`).set("Accept", NAVEGADOR);
        assert.equal(r.status, 404);
        assert.ok(esHtml(r));
    });

    it("una tarea que no existe sigue en JSON aunque la pida el navegador (la ruta sí existe)", async () => {
        const r = await ana.agente.get(`${API}/tareas/00000000-0000-4000-8000-000000000000`).set("Accept", NAVEGADOR);
        assert.equal(r.status, 404);
        assert.ok(esJson(r));
    });

    it("un método que la ruta no tiene → 405 en JSON con Allow", async () => {
        const r = await ana.agente.put(`${API}/tareas`).set("X-CSRF-Token", ana.csrf).send({});
        assert.equal(r.status, 405);
        assert.ok(esJson(r));
        assert.ok(r.headers.allow);
    });
});

describe("Cuerpos que no se pueden leer", () => {
    const enviar = (tipo, cuerpo) => ana.agente.post(`${API}/tareas`).set("X-CSRF-Token", ana.csrf).set("Content-Type", tipo).send(cuerpo);

    it("JSON mal formado → 400", async () => {
        const r = await enviar("application/json", "{titulo:");
        assert.equal(r.status, 400);
        assert.equal(r.body.ok, false);
    });

    it("texto plano en vez de JSON → 415", async () => {
        assert.equal((await enviar("text/plain", "hola")).status, 415);
    });

    it("más de 1 MB → 413", async () => {
        assert.equal((await enviar("application/json", JSON.stringify({ titulo: "x".repeat(2_000_000) }))).status, 413);
    });
});

describe("Texto dañado: no está en UTF-8", () => {
    /** "tóner" escrito en Latin-1, como lo enviaría un programa mal configurado. */
    const enLatin1 = (texto) => Buffer.from(texto, "latin1");
    // serialize(x => x): que supertest envíe los bytes tal cual; si no, convierte el Buffer a JSON por su cuenta.
    const enviar = (metodo, ruta, buffer) => ana.agente[metodo](API + ruta).set("X-CSRF-Token", ana.csrf)
        .set("Content-Type", "application/json").serialize((bytes) => bytes).send(buffer);

    it("crear con el título dañado → 400 en «titulo», con un mensaje que habla de UTF-8", async () => {
        const r = await enviar("post", "/tareas", enLatin1('{"titulo":"Comprar tóner"}'));
        assert.equal(r.status, 400);
        assert.match(r.body.errores.titulo, /UTF-8/);
    });

    it("la descripción dañada → 400 en «descripcion»", async () => {
        const r = await enviar("post", "/tareas", enLatin1('{"titulo":"Ok","descripcion":"Referencia del tóner"}'));
        assert.ok(r.body.errores?.descripcion);
    });

    it("en UTF-8 se guarda intacto, y editarlo con texto dañado no lo cambia", async () => {
        const creada = await enviar("post", "/tareas", Buffer.from('{"titulo":"Comprar tóner"}', "utf8"));
        assert.equal(creada.body.datos.titulo, "Comprar tóner");
        const id = creada.body.datos.id;
        assert.equal((await enviar("patch", `/tareas/${id}`, enLatin1('{"titulo":"Tóner 85A"}'))).status, 400);
        assert.equal((await ana.get(`/tareas/${id}`)).body.datos.titulo, "Comprar tóner");
    });

    it("buscar con el carácter de reemplazo (�) → 400; con «tóner» bien escrito la encuentra", async () => {
        assert.equal((await ana.get("/tareas?buscar=t%EF%BF%BDner")).status, 400);
        assert.equal((await ana.get("/tareas?buscar=t%C3%B3ner")).body.meta.total, 1);
    });
});

describe("Error del servidor (500) sin detalles técnicos (RNF-07)", () => {
    // Una mini app con rutas que fallan, usando el MISMO manejarErrores de la app real.
    const conFallas = express();
    conFallas.get("/falla", () => { throw new Error("detalle secreto: conexión rechazada"); });
    conFallas.get("/api/falla", () => { throw new Error("detalle secreto de la api"); });
    conFallas.use(manejarErrores);

    it("en una página → 500 en HTML «Algo falló de nuestro lado», sin el mensaje ni el stack", async () => {
        const r = await request(conFallas).get("/falla");
        assert.equal(r.status, 500);
        assert.ok(esHtml(r));
        assert.match(r.text, /Algo falló de nuestro lado/);
        assert.doesNotMatch(r.text, /secreto|at .*\.js/);
    });

    it("en la API → 500 en JSON, sin el mensaje ni el stack", async () => {
        const r = await request(conFallas).get("/api/falla");
        assert.equal(r.status, 500);
        assert.equal(r.body.ok, false);
        assert.doesNotMatch(r.text, /secreto|at .*\.js/);
    });
});

describe("Archivos del frontend", () => {
    it("el Service Worker y la página sin conexión se sirven", async () => {
        const sw = await http().get("/sw.js");
        assert.equal(sw.status, 200);
        assert.match(sw.headers["content-type"], /javascript/);
        assert.match((await http().get("/errores/sin-conexion.html")).text, /Sin conexión/);
    });
});
