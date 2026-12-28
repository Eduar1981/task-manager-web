// frontend-avisos.test.js — El store de avisos (toasts) guarda como máximo 3 (guía 1.16, iteración 11).
// Es un módulo del navegador sin DOM: se importa y se prueba como cualquier función.
import { describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import { storeAvisos } from "../public/js/componentes/avisos.js";

describe("Avisos flotantes", () => {
    it("guarda como máximo 3 y deja fuera el más viejo", () => {
        mock.timers.enable({ apis: ["setTimeout"] });
        try {
            const avisos = { ...storeAvisos, lista: [] };
            for (const texto of ["uno", "dos", "tres", "cuatro"]) avisos.info(texto);
            assert.deepEqual(avisos.lista.map((a) => a.texto), ["dos", "tres", "cuatro"]);
        } finally {
            mock.timers.reset();
        }
    });

    it("cada aviso se cierra solo a los 4 s", () => {
        mock.timers.enable({ apis: ["setTimeout"] });
        try {
            const avisos = { ...storeAvisos, lista: [] };
            avisos.exito("Hola, Ana, buenos días.");
            mock.timers.tick(3999);
            assert.equal(avisos.lista.length, 1);
            mock.timers.tick(1);
            assert.equal(avisos.lista.length, 0);
        } finally {
            mock.timers.reset();
        }
    });
});
