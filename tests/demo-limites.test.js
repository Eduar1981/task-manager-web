// demo-limites.test.js — El límite en memoria de POST /auth/demo: DEMO_POR_IP = 5 por hora (iteración 9).
//
// Archivo aparte porque el contador vive en la memoria del proceso: demo.test.js sube DEMO_POR_IP
// para que este límite no le estorbe. Aquí queda el valor por defecto aprobado, 5.
import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";

process.env.DEMO_ACTIVA = "true";
delete process.env.DEMO_POR_IP;
const { app, pool, env, request, API, limpiarBase } = await import("./ayudas/preparar.js");

const pedirDemo = (agente = request(app)) => agente.post(`${API}/auth/demo`).set("Content-Type", "application/json").send({});

before(limpiarBase);
after(() => pool.end());

describe("Límite en memoria: 5 demos por hora por IP", () => {
    it("DEMO_POR_IP vale 5 por defecto", () => {
        assert.equal(env.demo.porIp, 5);
    });

    it("las respuestas 200 (seguir en la propia demo) no gastan el límite", async () => {
        const agente = request.agent(app);
        assert.equal((await pedirDemo(agente)).status, 201);
        for (let i = 0; i < 6; i++) assert.equal((await pedirDemo(agente)).status, 200, `vuelta ${i}`);
    });

    it("la sexta demo creada da 429 aunque se borre log_accesos: el contador en memoria sigue", async () => {
        for (let i = 2; i <= 5; i++) assert.equal((await pedirDemo()).status, 201, `demo ${i}`);
        // Sin las filas demo_creada, el conteo en la base daría 0: el 429 sale de la memoria.
        await pool.query("DELETE FROM log_accesos");
        const r = await pedirDemo();
        assert.equal(r.status, 429);
        assert.match(r.body.mensaje, /^Ya creaste varias demos\. Espera (60 minutos|59 minutos)\.$/);
        assert.ok(r.headers["retry-after"]);
        const [[{ n }]] = await pool.query("SELECT COUNT(*) AS n FROM usuarios WHERE es_demo = 1");
        assert.equal(Number(n), 5);
    });
});
