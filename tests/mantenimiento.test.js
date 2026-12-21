// mantenimiento.test.js — Modo mantenimiento (etapa 9, P-08).
//
// La app tiene que arrancar YA con MANTENIMIENTO=true, por eso se pone antes de importar
// preparar.js (con import() dinámico). Como node --test corre cada archivo en su propio
// proceso, esto no afecta a las demás pruebas.
import { describe, it, after } from "node:test";
import assert from "node:assert/strict";

process.env.MANTENIMIENTO = "true";
const { app, pool, request, API } = await import("./ayudas/preparar.js");

const http = () => request(app);
after(() => pool.end());

describe("Con MANTENIMIENTO=true", () => {
    it("cualquier página → 503 «Estamos mejorando el sistema», sin caché y con Retry-After", async () => {
        for (const ruta of ["/", "/login.html", "/no-existe"]) {
            const r = await http().get(ruta);
            assert.equal(r.status, 503, ruta);
            assert.match(r.headers["content-type"], /text\/html/);
            assert.match(r.text, /Estamos mejorando el sistema/);
            assert.equal(r.headers["cache-control"], "no-store");
            assert.equal(r.headers["retry-after"], "600");
        }
    });

    it("la API → 503 en JSON con el mismo mensaje (también /salud)", async () => {
        for (const ruta of [`${API}/salud`, `${API}/tareas`]) {
            const r = await http().get(ruta);
            assert.equal(r.status, 503, ruta);
            assert.equal(r.body.ok, false);
            assert.equal(r.body.mensaje, "Estamos mejorando el sistema. Vuelve en unos minutos.");
        }
    });

    it("nadie puede iniciar sesión ni crear tareas mientras tanto", async () => {
        assert.equal((await http().post(`${API}/auth/login`).send({ correo: "a@b.co", password: "x" })).status, 503);
        assert.equal((await http().post(`${API}/tareas`).send({ titulo: "x" })).status, 503);
    });

    it("el CSS, el logo y las fuentes sí se entregan, para que la página 503 se vea bien", async () => {
        for (const ruta of ["/css/estilos.css", "/css/tokens.css", "/img/logo.svg", "/fonts/inter-latin-400-normal.woff2"]) {
            assert.equal((await http().get(ruta)).status, 200, ruta);
        }
    });

    it("las cabeceras de seguridad siguen puestas", async () => {
        assert.ok((await http().get("/")).headers["content-security-policy"]);
    });
});
