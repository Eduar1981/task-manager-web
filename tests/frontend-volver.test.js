// frontend-volver.test.js — Al volver a entrar, la misma pantalla (ADR-024, punto 4).
import { afterEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { CLAVE_VOLVER, destinoTrasLogin, esRutaDeLaApp, guardarPantalla, olvidarPantalla } from "../public/js/utilidades/volver.js";
import { login } from "../public/js/componentes/auth.js";

/** sessionStorage de mentira. */
function almacen(inicial = {}) {
    const datos = { ...inicial };
    return {
        datos,
        getItem: (k) => (k in datos ? datos[k] : null),
        setItem: (k, v) => { datos[k] = String(v); },
        removeItem: (k) => { delete datos[k]; },
    };
}

describe("La pantalla a la que se vuelve (utilidades/volver.js)", () => {
    it("vuelve a la lista con su búsqueda, filtros, orden y página", () => {
        const a = almacen();
        guardarPantalla(a, "uuid-ana", { pathname: "/", search: "?buscar=informe&completada=false&pagina=2" });
        assert.equal(destinoTrasLogin(a, "uuid-ana"), "/?buscar=informe&completada=false&pagina=2");
    });

    it("si entra otra persona en la misma pestaña, va al inicio", () => {
        const a = almacen();
        guardarPantalla(a, "uuid-ana", { pathname: "/", search: "?pagina=3" });
        assert.equal(destinoTrasLogin(a, "uuid-luis"), "/");
    });

    it("solo la página de la app: nunca otro sitio ni otra página", () => {
        for (const ruta of ["/", "/?pagina=2", "/index.html?buscar=a"]) assert.equal(esRutaDeLaApp(ruta), true, ruta);
        for (const ruta of ["//otro.com", "https://otro.com/", "/login.html", "/errores/401.html", "/?a=1#x", "javascript:alert(1)", null, "/".padEnd(600, "a")]) {
            assert.equal(esRutaDeLaApp(ruta), false, String(ruta));
        }
        const a = almacen({ [CLAVE_VOLVER]: JSON.stringify({ usuario: "uuid-ana", ruta: "//otro.com" }) });
        assert.equal(destinoTrasLogin(a, "uuid-ana"), "/");
    });

    it("sin nada guardado, con un dato dañado o tras «Cerrar sesión», al inicio", () => {
        assert.equal(destinoTrasLogin(almacen(), "uuid-ana"), "/");
        assert.equal(destinoTrasLogin(almacen({ [CLAVE_VOLVER]: "{roto" }), "uuid-ana"), "/");
        const a = almacen();
        guardarPantalla(a, "uuid-ana", { pathname: "/", search: "?pagina=2" });
        olvidarPantalla(a);
        assert.equal(destinoTrasLogin(a, "uuid-ana"), "/");
    });

    it("sin usuario conocido todavía no anota nada", () => {
        const a = almacen();
        guardarPantalla(a, "", { pathname: "/", search: "?pagina=2" });
        assert.deepEqual(a.datos, {});
    });
});

describe("Iniciar sesión después de que venció (componentes/auth.js)", () => {
    afterEach(() => { for (const n of ["fetch", "document", "window", "sessionStorage", "localStorage"]) delete globalThis[n]; });

    it("entra a la pantalla guardada y no toca el descanso guardado (sigue en su tiempo)", async () => {
        const paginas = [];
        const descanso = JSON.stringify({ id: "s1-descanso", fin: Date.now() + 10 * 60 * 1000, minutos: 15, largo: true });
        globalThis.localStorage = almacen({ "tareas:descanso:uuid-ana": descanso });
        globalThis.sessionStorage = almacen();
        guardarPantalla(globalThis.sessionStorage, "uuid-ana", { pathname: "/", search: "?orden=prioridad&dir=asc&pagina=2" });
        globalThis.document = { cookie: "", getElementById: () => null };
        globalThis.window = { location: { assign: (p) => paginas.push(p) } };
        globalThis.fetch = async () => ({
            status: 200, ok: true, headers: { get: () => null },
            json: async () => ({ ok: true, mensaje: "Hola, Ana.", datos: { id: "uuid-ana", nombre: "Ana", correo: "ana@prueba.com" } }),
        });
        const pantalla = login();
        pantalla.formulario.correo = "ana@prueba.com";
        pantalla.formulario.password = "clave de prueba 1";
        await pantalla.enviar();
        assert.deepEqual(paginas, ["/?orden=prioridad&dir=asc&pagina=2"]);
        assert.equal(globalThis.localStorage.getItem("tareas:descanso:uuid-ana"), descanso);
    });
});
