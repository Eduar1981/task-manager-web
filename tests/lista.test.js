// lista.test.js — Listar: filtro, orden, paginación y búsqueda (RF-12, RF-18, RF-19, RF-25, RF-26).
import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { pool, limpiarBase, usuarioConSesion } from "./ayudas/preparar.js";

const titulos = (r) => r.body.datos.map((t) => t.titulo);
after(() => pool.end());

describe("Filtro, orden y búsqueda (cuatro tareas de ejemplo)", () => {
    let ana;
    before(async () => {
        await limpiarBase();
        ana = await usuarioConSesion({ correo: "ana.lista@correo.com" });
        await ana.post("/tareas", { titulo: "Pagar arriendo", descripcion: "Transferir antes del día 5", prioridad: "alta", fecha_inicio: "2026-12-09", fecha_fin_estimada: "2026-12-12" });
        await ana.post("/tareas", { titulo: "Comprar tóner", descripcion: "Referencia 85A", prioridad: "baja", fecha_inicio: "2026-12-11", fecha_fin_estimada: "2026-12-20" });
        await ana.post("/tareas", { titulo: "Revisar el SDD", prioridad: "media", fecha_inicio: "2026-12-10" });
        const contador = await ana.post("/tareas", { titulo: "Llamar al contador", descripcion: "Preguntar por la FACTURA", prioridad: "baja", fecha_inicio: "2026-12-01", fecha_fin_estimada: "2026-12-07" });
        await ana.patch(`/tareas/${contador.body.datos.id}`, { completada: true });
    });

    describe("Filtro por estado (RF-12)", () => {
        it("completada=true → solo las completadas", async () => {
            assert.deepEqual(titulos(await ana.get("/tareas?completada=true")), ["Llamar al contador"]);
        });
        it("completada=false → solo las pendientes", async () => {
            const r = await ana.get("/tareas?completada=false");
            assert.equal(r.body.meta.total, 3);
            assert.ok(r.body.datos.every((t) => t.completada === false));
        });
        it("un valor no válido o un filtro que no existe → 400", async () => {
            assert.equal((await ana.get("/tareas?completada=x")).status, 400);
            assert.equal((await ana.get("/tareas?color=rojo")).status, 400);
        });
    });

    describe("Orden por defecto (RF-18)", () => {
        it("pendientes primero; por fecha fin; las que no tienen, al final de su grupo", async () => {
            assert.deepEqual(titulos(await ana.get("/tareas")), ["Pagar arriendo", "Comprar tóner", "Revisar el SDD", "Llamar al contador"]);
        });
    });

    describe("Búsqueda (RF-25)", () => {
        it("sin distinguir mayúsculas: «ARRI» → Pagar arriendo", async () => {
            assert.deepEqual(titulos(await ana.get("/tareas?buscar=ARRI")), ["Pagar arriendo"]);
        });
        for (const q of ["toner", "TONER", "TÓNER", "tÓnEr"]) {
            it(`sin distinguir tildes: «${q}» → Comprar tóner`, async () => {
                assert.deepEqual(titulos(await ana.get(`/tareas?buscar=${encodeURIComponent(q)}`)), ["Comprar tóner"]);
            });
        }
        it("busca también en la descripción", async () => {
            assert.deepEqual(titulos(await ana.get("/tareas?buscar=factura")), ["Llamar al contador"]);
        });
        it("se combina con el filtro: «factura» entre las pendientes → nada, total 0", async () => {
            const r = await ana.get("/tareas?buscar=factura&completada=false");
            assert.equal(r.body.datos.length, 0);
            assert.equal(r.body.meta.total, 0);
        });
        it("se combina con la paginación: meta.total cuenta solo los resultados", async () => {
            const r = await ana.get("/tareas?buscar=a&por_pagina=1");
            assert.equal(r.body.datos.length, 1);
            assert.equal(r.body.meta.total, 4);
            assert.equal(r.body.meta.total_paginas, 4);
        });
        it("buscar vacío equivale a no buscar", async () => {
            assert.equal((await ana.get("/tareas?buscar=")).body.meta.total, 4);
        });
        it("más de 100 caracteres o el parámetro repetido → 400 en «buscar»", async () => {
            assert.ok((await ana.get(`/tareas?buscar=${"x".repeat(101)}`)).body.errores?.buscar);
            assert.ok((await ana.get("/tareas?buscar=a&buscar=b")).body.errores?.buscar);
        });
    });

    describe("Orden por columna (RF-26)", () => {
        it("prioridad descendente: por importancia (alta, media, baja), no alfabético", async () => {
            const r = await ana.get("/tareas?orden=prioridad&dir=desc");
            assert.deepEqual(r.body.datos.map((t) => t.prioridad), ["alta", "media", "baja", "baja"]);
            assert.equal(titulos(r)[2], "Comprar tóner", "el empate se resuelve con RF-18: pendiente primero");
        });
        it("sin dir es ascendente", async () => {
            assert.equal((await ana.get("/tareas?orden=prioridad")).body.datos[0].prioridad, "baja");
        });
        it("título: de la A a la Z", async () => {
            assert.deepEqual(titulos(await ana.get("/tareas?orden=titulo")), ["Comprar tóner", "Llamar al contador", "Pagar arriendo", "Revisar el SDD"]);
        });
        it("fecha fin: las que no tienen van al final en las dos direcciones", async () => {
            const asc = titulos(await ana.get("/tareas?orden=fecha_fin_estimada&dir=asc"));
            const desc = titulos(await ana.get("/tareas?orden=fecha_fin_estimada&dir=desc"));
            assert.equal(asc[0], "Llamar al contador");
            assert.equal(desc[0], "Comprar tóner");
            assert.equal(asc.at(-1), "Revisar el SDD");
            assert.equal(desc.at(-1), "Revisar el SDD");
        });
        it("un orden fuera de la lista blanca, o con SQL, → 400 en «orden»", async () => {
            assert.ok((await ana.get("/tareas?orden=estado")).body.errores?.orden);
            assert.ok((await ana.get(`/tareas?orden=${encodeURIComponent("titulo; DROP TABLE tareas")}`)).body.errores?.orden);
        });
        it("un dir no válido, o dir sin orden, → 400 en «dir»", async () => {
            assert.ok((await ana.get("/tareas?orden=titulo&dir=arriba")).body.errores?.dir);
            assert.ok((await ana.get("/tareas?dir=desc")).body.errores?.dir);
        });
        it("tres errores a la vez → 400 con los tres campos", async () => {
            const r = await ana.get(`/tareas?orden=nada&dir=nada&buscar=${"x".repeat(101)}`);
            assert.equal(r.status, 400);
            assert.deepEqual(Object.keys(r.body.errores).sort(), ["buscar", "dir", "orden"]);
        });
    });
});

describe("Comodines de LIKE: se buscan como texto", () => {
    let ana;
    before(async () => {
        ana = await usuarioConSesion({ correo: "ana.comodines@correo.com" });
        for (const titulo of ["Revisar 100% del informe", "Revisar 1000 facturas", "Archivo_v2", "ArchivoXv2", "Ruta C:\\datos", "'; DROP TABLE tareas; --"]) {
            await ana.post("/tareas", { titulo });
        }
    });
    const busca = async (q) => titulos(await ana.get(`/tareas?buscar=${encodeURIComponent(q)}`));

    it("«100%» no encuentra «1000»", async () => assert.deepEqual(await busca("100%"), ["Revisar 100% del informe"]));
    it("«_v2» no encuentra «Xv2»", async () => assert.deepEqual(await busca("_v2"), ["Archivo_v2"]));
    it("la barra invertida funciona", async () => assert.deepEqual(await busca("C:\\d"), ["Ruta C:\\datos"]));
    it("buscar «'; drop» encuentra la tarea, sin error de SQL", async () => assert.deepEqual(await busca("'; drop"), ["'; DROP TABLE tareas; --"]));
});

describe("Paginación (RF-19)", () => {
    let ana;
    before(async () => {
        ana = await usuarioConSesion({ correo: "ana.paginas@correo.com" });
        for (let i = 1; i <= 25; i++) await ana.post("/tareas", { titulo: `Lote ${String(i).padStart(2, "0")}` });
    });

    it("sin parámetros: 20 por página, total 25 y 2 páginas", async () => {
        const r = await ana.get("/tareas");
        assert.equal(r.body.datos.length, 20);
        assert.deepEqual(r.body.meta, { pagina: 1, por_pagina: 20, total: 25, total_paginas: 2 });
    });

    it("pagina=2 trae las 5 restantes", async () => {
        assert.equal((await ana.get("/tareas?pagina=2")).body.datos.length, 5);
    });

    it("pagina=3 de 10 por página, en orden de título: Lote 21 a 25", async () => {
        assert.deepEqual(titulos(await ana.get("/tareas?pagina=3&por_pagina=10&orden=titulo")), ["Lote 21", "Lote 22", "Lote 23", "Lote 24", "Lote 25"]);
    });

    it("por_pagina=500 se reduce a 100", async () => {
        assert.equal((await ana.get("/tareas?por_pagina=500")).body.meta.por_pagina, 100);
    });

    it("una página fuera de rango → lista vacía, con el total", async () => {
        const r = await ana.get("/tareas?pagina=9");
        assert.equal(r.status, 200);
        assert.equal(r.body.datos.length, 0);
        assert.equal(r.body.meta.total, 25);
    });

    it("pagina=0 o por_pagina=abc → 400", async () => {
        assert.ok((await ana.get("/tareas?pagina=0")).body.errores?.pagina);
        assert.ok((await ana.get("/tareas?por_pagina=abc")).body.errores?.por_pagina);
    });
});
