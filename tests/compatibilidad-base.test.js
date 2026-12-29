// compatibilidad-base.test.js — La app exige MariaDB 10.11.8 o superior y cada conexión queda con
// innodb_snapshot_isolation = ON, junto a time_zone (SDD §4.6). Lo que no hay en el equipo
// (MySQL, una MariaDB vieja) se prueba con la función pura y con una base simulada.
import { describe, it, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pool } from "./ayudas/preparar.js";
import { problemaDeVersion, revisarCompatibilidad, VERSION_MINIMA } from "../src/config/db.js";

after(() => pool.end());

describe("Versión de la base (SDD §4.6)", () => {
    it(`la mínima es MariaDB ${VERSION_MINIMA}`, () => assert.equal(VERSION_MINIMA, "10.11.8"));

    it("sirven la 10.11.8, la local 10.11.19, la 11.4 y la 12.3 de Hostinger", () => {
        for (const v of ["10.11.8-MariaDB", "10.11.19-MariaDB", "11.4.2-MariaDB-ubu2404", "12.3.4-MariaDB-log", "10.12.0-MariaDB"]) {
            assert.equal(problemaDeVersion(v), null, v);
        }
    });

    it("una MariaDB anterior a 10.11.8 no sirve, y el mensaje dice cuál exige y por qué", () => {
        for (const v of ["10.11.7-MariaDB", "10.6.18-MariaDB", "10.4.32-MariaDB", "5.5.68-MariaDB"]) {
            const mensaje = problemaDeVersion(v);
            assert.match(mensaje, /exige MariaDB 10\.11\.8 o superior/, v);
            assert.match(mensaje, /innodb_snapshot_isolation/, v);
        }
    });

    it("MySQL no sirve, y el mensaje lo dice", () => {
        for (const v of ["8.0.36", "8.4.3", "5.7.44-log"]) {
            assert.match(problemaDeVersion(v), /^La base es MySQL .*no funciona con MySQL/, v);
        }
    });
});

describe("Revisión al arrancar", () => {
    /** Una base simulada: responde VERSION() y la variable como se le diga. */
    const simulada = (version, variable) => async (sql) => {
        if (sql.includes("VERSION()")) return [[{ version }]];
        if (variable instanceof Error) throw variable;
        return [[{ valor: variable }]];
    };
    const sinVariable = Object.assign(new Error("Unknown system variable 'innodb_snapshot_isolation'"),
        { code: "ER_UNKNOWN_SYSTEM_VARIABLE", errno: 1193 });

    it("con la base de pruebas: todo bien", async () => {
        assert.equal(await revisarCompatibilidad(), null);
    });

    it("si la variable no existe, lo explica", async () => {
        const mensaje = await revisarCompatibilidad(simulada("10.11.9-MariaDB", sinVariable));
        assert.match(mensaje, /no tiene la variable innodb_snapshot_isolation/);
        assert.match(mensaje, /exige MariaDB 10\.11\.8 o superior y no funciona con MySQL/);
    });

    it("si la conexión quedó en OFF, lo dice", async () => {
        assert.match(await revisarCompatibilidad(simulada("12.3.4-MariaDB", 0)), /innodb_snapshot_isolation = 0, no ON/);
    });

    it("con MySQL se detiene en la versión, sin consultar la variable", async () => {
        let consultas = 0;
        const mensaje = await revisarCompatibilidad(async (sql) => { consultas++; return simulada("8.0.36", 1)(sql); });
        assert.match(mensaje, /MySQL/);
        assert.equal(consultas, 1);
    });

    it("otro error de la base no se confunde con la versión: se lanza", async () => {
        const caida = Object.assign(new Error("perdida"), { code: "PROTOCOL_CONNECTION_LOST" });
        await assert.rejects(revisarCompatibilidad(simulada("10.11.19-MariaDB", caida)), /perdida/);
    });
});

describe("Cada conexión del pool", () => {
    it("queda con innodb_snapshot_isolation = ON y en hora de Colombia, también varias a la vez", async () => {
        // Cuatro conexiones prestadas al mismo tiempo: el pool tiene que abrir varias nuevas.
        const conexiones = await Promise.all([1, 2, 3, 4].map(() => pool.getConnection()));
        try {
            const ids = new Set();
            for (const c of conexiones) {
                const [[f]] = await c.query(
                    "SELECT CONNECTION_ID() AS id, @@session.innodb_snapshot_isolation AS snapshot, @@session.time_zone AS zona");
                ids.add(f.id);
                assert.equal(Number(f.snapshot), 1);
                assert.equal(f.zona, "-05:00");
            }
            assert.equal(ids.size, 4);
        } finally {
            conexiones.forEach((c) => c.release());
        }
    });

    it("es de la SESIÓN: el código nunca usa SET GLOBAL", () => {
        const codigo = readFileSync(new URL("../src/config/db.js", import.meta.url), "utf8");
        assert.match(codigo, /SET SESSION innodb_snapshot_isolation = ON/);
        assert.doesNotMatch(codigo, /SET\s+GLOBAL/i);
    });
});
