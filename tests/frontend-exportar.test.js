// frontend-exportar.test.js — Lógica del modal «Exportar tiempos» SIN navegador (iteración 11, paso 4).
// public/js/utilidades/exportar.js es puro: se importa aquí igual que en el navegador.
// Cubre: el rango por defecto, la validación con los MISMOS textos del servidor, los textos
// del resumen y del botón (mockup P-11) y el nombre del archivo de Content-Disposition.

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
    diasDelRango, erroresRango, nombreDelArchivo, rangoPorDefecto, textoDescargar, textoSesiones, textoTiempoTotal,
} from "../public/js/utilidades/exportar.js";
import { validarExportar } from "../src/validators/pomodoro.validator.js";

describe("Rango del modal «Exportar tiempos» (RF-46)", () => {
    it("por defecto, del 1 del mes a hoy", () => {
        assert.deepEqual(rangoPorDefecto("2026-12-21"), { desde: "2026-12-01", hasta: "2026-12-21" });
        assert.deepEqual(rangoPorDefecto("2026-12-01"), { desde: "2026-12-01", hasta: "2026-12-01" });
    });

    it("un rango válido no tiene errores; 366 días todavía sí", () => {
        assert.deepEqual(erroresRango("2026-12-01", "2026-12-21"), {});
        assert.deepEqual(erroresRango("2025-01-01", "2026-01-01"), {});
        assert.equal(diasDelRango("2025-01-01", "2026-01-01"), 366);
    });

    it("campos vacíos (fecha a medio escribir en <input type=date>)", () => {
        assert.deepEqual(erroresRango("", "2026-12-21"), { desde: "Elige la fecha «Desde»." });
        assert.deepEqual(erroresRango("2026-12-01", ""), { hasta: "Elige la fecha «Hasta»." });
    });

    it("los mismos textos que el servidor: fechas al revés, fecha inexistente y más de 366 días", () => {
        for (const [desde, hasta] of [["2026-12-22", "2026-12-01"], ["2026-02-30", "2026-03-01"], ["2025-01-01", "2026-01-02"]]) {
            const servidor = validarExportar({ desde, hasta }).errores;
            assert.deepEqual(erroresRango(desde, hasta), servidor, `${desde} a ${hasta}`);
        }
    });
});

describe("Textos del modal (mockup P-11)", () => {
    it("resumen: «12 sesiones · 5 h 0 min»", () => {
        assert.equal(textoSesiones(12), "12 sesiones");
        assert.equal(textoSesiones(1), "1 sesión");
        assert.equal(textoTiempoTotal(18000), "5 h 0 min");
        assert.equal(textoTiempoTotal(18000 + 47 * 60 + 30), "5 h 47 min");
        assert.equal(textoTiempoTotal(378), "6 min");
        assert.equal(textoTiempoTotal(59), "59 s");
    });

    it("botón: «Descargar 12 sesiones», «Descargar 1 sesión» y «Descargar» sin sesiones", () => {
        assert.equal(textoDescargar(12), "Descargar 12 sesiones");
        assert.equal(textoDescargar(1), "Descargar 1 sesión");
        assert.equal(textoDescargar(0), "Descargar");
    });

    it("nombre del archivo de Content-Disposition, con o sin comillas", () => {
        const nombre = "tiempos-2026-12-01-a-2026-12-21.csv";
        assert.equal(nombreDelArchivo(`attachment; filename="${nombre}"`, "x"), nombre);
        assert.equal(nombreDelArchivo(`attachment; filename=${nombre}`, "x"), nombre);
        assert.equal(nombreDelArchivo(null, "respaldo.csv"), "respaldo.csv");
    });
});
