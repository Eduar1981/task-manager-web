// service-worker.test.js — La caché del Service Worker cambia de versión cuando cambia lo que guarda.
//
// sw.js guarda una copia de la página «Sin conexión» con su CSS, logo, favicon y fuentes, y solo la
// vuelve a descargar cuando cambia VERSION (ADR-017). Si alguien cambia estilos.css o el logo y
// olvida subir VERSION, quien abra la app sin internet ve la copia vieja. Esta prueba guarda la
// huella (SHA-256) de esos archivos por versión: si los archivos cambian y VERSION no, falla.
//
// Cuando falle: sube VERSION en public/sw.js y agrega aquí la huella nueva que muestra el error.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const leer = (ruta, codificacion) => readFileSync(new URL(`../public${ruta}`, import.meta.url), codificacion);

/** Huella de los archivos guardados en cada versión de la caché (desde la v8, guía 1.20). */
const HUELLAS = {
    8: "848b0cd4916b563f",
};

function archivosGuardados() {
    const sw = leer("/sw.js", "utf8");
    const pagina = sw.match(/const PAGINA_SIN_CONEXION = "([^"]+)"/)[1];
    const lista = sw.slice(sw.indexOf("const ARCHIVOS")).split("];")[0];
    return [pagina, ...[...lista.matchAll(/"(\/[^"]+)"/g)].map((m) => m[1])];
}

function huella(archivos) {
    const hash = createHash("sha256");
    for (const archivo of archivos) {
        let contenido = leer(archivo);
        // Los de texto con finales LF, como en el repositorio (.gitattributes), aunque Windows los cambie.
        if (!archivo.endsWith(".woff2")) contenido = Buffer.from(contenido.toString("utf8").replaceAll("\r\n", "\n"));
        hash.update(`${archivo}\0`);
        hash.update(contenido);
    }
    return hash.digest("hex").slice(0, 16);
}

describe("Caché del Service Worker", () => {
    it("guarda la página sin conexión con todo lo que usa", () => {
        assert.deepEqual(archivosGuardados(), [
            "/errores/sin-conexion.html", "/css/tokens.css", "/css/estilos.css", "/img/logo.svg", "/img/favicon.svg",
            "/fonts/inter-latin-400-normal.woff2", "/fonts/inter-latin-500-normal.woff2",
            "/fonts/inter-latin-600-normal.woff2", "/fonts/inter-latin-700-normal.woff2",
        ]);
    });

    it("si cambia un archivo guardado, VERSION sube", () => {
        const version = Number(leer("/sw.js", "utf8").match(/const VERSION = "tareas-sin-conexion-v(\d+)"/)[1]);
        const actual = huella(archivosGuardados());
        assert.ok(version in HUELLAS,
            `sw.js está en v${version}, pero esta prueba no tiene su huella. Agrega a HUELLAS: ${version}: "${actual}"`);
        assert.equal(actual, HUELLAS[version],
            `Cambió algún archivo que guarda el Service Worker y VERSION sigue en v${version}. `
            + `Sube VERSION en public/sw.js a v${version + 1} y agrega a HUELLAS: ${version + 1}: "${actual}"`);
    });
});
