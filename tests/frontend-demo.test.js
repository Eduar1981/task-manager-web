// frontend-demo.test.js — Interfaz de la demo en el navegador (iteración 9, paso 5, RF-59).
//
// Como frontend-pomodoro: los módulos del navegador se importan en Node. Lo que necesitan del
// navegador (fetch, document.cookie, window, sessionStorage, los <dialog>) se reemplaza por
// objetos de mentira que anotan lo que se les pidió.
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
    AVISO_MS, anuncioAviso, ayudaDemo, faseDemo, horaDeVencimiento, textoDuracion, textosBanda,
} from "../public/js/utilidades/demo.js";
import { demo } from "../public/js/componentes/demo.js";
import { login, registro } from "../public/js/componentes/auth.js";
import { sesion } from "../public/js/componentes/sesion.js";

const MINUTO = 60 * 1000;
/** Las horas llevan espacios que no se parten (\u00a0); para leer las pruebas, espacios normales. */
const normal = (texto) => texto.replaceAll("\u00a0", " ");
const normales = (objeto) => Object.fromEntries(Object.entries(objeto).map(([k, v]) => [k, normal(v)]));

describe("Textos de la demo (utilidades/demo.js)", () => {
    it("la duración en palabras, desde los segundos de la configuración", () => {
        assert.equal(textoDuracion(7200), "2 horas");
        assert.equal(textoDuracion(3600), "1 hora");
        assert.equal(textoDuracion(1800), "30 minutos");
        assert.equal(textoDuracion(60), "1 minuto");
        assert.equal(textoDuracion(5400), "1 hora y 30 minutos");
        assert.equal(textoDuracion(3660), "1 hora y 1 minuto");
    });

    it("la ayuda del botón dice la duración real, y sin ella no inventa una", () => {
        assert.equal(ayudaDemo(7200), "Sin correo ni contraseña. Una cuenta solo para ti, que se borra en 2 horas.");
        assert.equal(ayudaDemo(1800), "Sin correo ni contraseña. Una cuenta solo para ti, que se borra en 30 minutos.");
        assert.equal(ayudaDemo(null), "Sin correo ni contraseña. Una cuenta solo para ti, que se borra después de un rato.");
    });

    it("la hora de vencimiento se lee en hora de Colombia, en formato de 12 horas", () => {
        assert.equal(horaDeVencimiento("2026-12-28T15:45:00-05:00"), "3:45\u00a0p.\u00a0m.", "«p. m.» no se parte de la hora");
        assert.equal(normal(horaDeVencimiento("2026-12-28T15:45:00-05:00")), "3:45 p. m.");
        assert.equal(normal(horaDeVencimiento("2026-12-28T09:05:00-05:00")), "9:05 a. m.");
        assert.equal(normal(horaDeVencimiento("2026-12-28T00:10:00-05:00")), "12:10 a. m.");
        assert.equal(normal(horaDeVencimiento("2026-12-28T12:00:00-05:00")), "12:00 p. m.");
        assert.equal(horaDeVencimiento(null), "");
        assert.equal(normal(horaDeVencimiento("mañana")), "");
    });

    it("la fase: normal, aviso en los últimos 5 minutos, terminada al llegar a la hora", () => {
        const vence = Date.parse("2026-12-28T15:45:00-05:00");
        assert.deepEqual(faseDemo(vence, vence - 60 * MINUTO), { fase: "normal", minutos: 60 });
        assert.deepEqual(faseDemo(vence, vence - AVISO_MS - 1), { fase: "normal", minutos: 6 });
        assert.deepEqual(faseDemo(vence, vence - AVISO_MS), { fase: "aviso", minutos: 5 });
        assert.deepEqual(faseDemo(vence, vence - 30 * 1000), { fase: "aviso", minutos: 1 }, "con 30 s, 1 minuto");
        assert.deepEqual(faseDemo(vence, vence), { fase: "terminada", minutos: 0 });
        assert.deepEqual(faseDemo(vence, vence + 1), { fase: "terminada", minutos: 0 });
    });

    it("la banda: el texto pedido, uno corto para el celular y el aviso en singular y plural", () => {
        const hora = "3:45 p. m.";
        assert.deepEqual(textosBanda({ fase: "normal", minutos: 90 }, hora), {
            largo: "Estás en la demo. No escribas datos reales. Todo se borra a las 3:45 p. m.",
            corto: "Demo: sin datos reales. Se borra a las 3:45 p. m.",
        });
        assert.deepEqual(textosBanda({ fase: "aviso", minutos: 5 }, hora), {
            largo: "Quedan 5 minutos de demo. No escribas datos reales. Todo se borra a las 3:45 p. m.",
            corto: "Quedan 5 min de demo. Se borra a las 3:45 p. m.",
        });
        assert.deepEqual(textosBanda({ fase: "aviso", minutos: 1 }, hora), {
            largo: "Queda 1 minuto de demo. No escribas datos reales. Todo se borra a las 3:45 p. m.",
            corto: "Queda 1 min de demo. Se borra a las 3:45 p. m.",
        });
        assert.equal(anuncioAviso(5, hora), "Quedan 5 minutos de demo. Todo se borra a las 3:45 p. m.");
        assert.equal(anuncioAviso(1, hora), "Queda 1 minuto de demo. Todo se borra a las 3:45 p. m.");
        // La una: «a la 1:34», no «a las 1:34».
        assert.equal(textosBanda({ fase: "normal", minutos: 9 }, "1:34 p. m.").largo, "Estás en la demo. No escribas datos reales. Todo se borra a la 1:34 p. m.");
        assert.equal(textosBanda({ fase: "aviso", minutos: 2 }, "1:05 a. m.").corto, "Quedan 2 min de demo. Se borra a la 1:05 a. m.");
        assert.equal(textosBanda({ fase: "normal", minutos: 9 }, "10:00 a. m.").corto, "Demo: sin datos reales. Se borra a las 10:00 a. m.");
    });
});

// ---------- Navegador de mentira ----------

let navegador;

/** Respuesta de fetch con la forma de nuestra API. */
const respuesta = (status, cuerpo, cabeceras = {}) => ({
    status, ok: status < 400, json: async () => cuerpo, headers: { get: (n) => cabeceras[n] ?? null },
});

function instalarNavegador(responder) {
    navegador = { pedidos: [], paginas: [], eventos: [], guardado: {} };
    globalThis.fetch = async (url, opciones = {}) => {
        navegador.pedidos.push(`${opciones.method ?? "GET"} ${url}`);
        return responder(url, opciones);
    };
    globalThis.document = { cookie: "csrf_token=abc", documentElement: { style: { setProperty() {} } }, addEventListener() {} };
    globalThis.window = {
        location: { assign: (p) => navegador.paginas.push(p) },
        dispatchEvent: (e) => navegador.eventos.push(e.type),
    };
    globalThis.sessionStorage = { setItem: (k, v) => { navegador.guardado[k] = v; } };
    globalThis.localStorage = {};
    globalThis.CustomEvent ??= class extends Event {};
}

function quitarNavegador() {
    for (const nombre of ["fetch", "document", "window", "sessionStorage", "localStorage"]) delete globalThis[nombre];
}

/** Un <dialog> de mentira: cuenta las veces que se abrió y se cerró. */
function dialogo() {
    return {
        open: false, abierto: 0, cerrado: 0,
        showModal() { this.open = true; this.abierto++; },
        close() { this.open = false; this.cerrado++; },
    };
}

/** El componente con su $store y sus $refs, como lo arma Alpine. */
function conAlpine(componente, store, refs) {
    return Object.assign(componente, { $store: { sesion: store, avisos: { error() {}, exito() {} } }, $refs: refs });
}

const VENCE = "2026-12-28T15:45:00-05:00";
const VENCE_MS = Date.parse(VENCE);
const tienda = (cambios = {}) => ({ id: "u1", nombre: "Visitante", esDemo: true, venceEn: VENCE, desfaseMs: 0, ...cambios });

describe("Banda y «La demo terminó» (componentes/demo.js)", () => {
    beforeEach(() => instalarNavegador(() => respuesta(200, { ok: true, datos: {} })));
    afterEach(() => { mock.timers.reset(); quitarNavegador(); });

    it("cuenta con el reloj del servidor: avisa a los 5 minutos una sola vez y termina a la hora", () => {
        mock.timers.enable({ apis: ["Date", "setInterval"], now: VENCE_MS - 10 * MINUTO });
        const refs = { banda: {}, dialogoTerminada: dialogo() };
        const banda = conAlpine(demo(), tienda(), refs);
        banda.arrancar();
        assert.equal(banda.enAviso, false);
        assert.equal(normal(banda.textoLargo), "Estás en la demo. No escribas datos reales. Todo se borra a las 3:45 p. m.");

        mock.timers.tick(5 * MINUTO);
        assert.equal(banda.enAviso, true);
        assert.deepEqual(banda.claseBanda, { "banda-demo--aviso": true });
        assert.equal(normal(banda.anuncio), "Quedan 5 minutos de demo. Todo se borra a las 3:45 p. m.");
        banda.anuncio = "";
        mock.timers.tick(MINUTO);
        assert.equal(banda.anuncio, "", "el lector de pantalla lo oye una vez, no cada segundo");
        assert.equal(normal(banda.textoCorto), "Quedan 4 min de demo. Se borra a las 3:45 p. m.");

        assert.equal(refs.dialogoTerminada.abierto, 0);
        mock.timers.tick(4 * MINUTO);
        assert.equal(refs.dialogoTerminada.abierto, 1, "a la hora, «La demo terminó»");
        mock.timers.tick(10 * 1000);
        assert.equal(refs.dialogoTerminada.abierto, 1, "el reloj se detiene: no se abre otra vez");
    });

    it("un navegador con la hora adelantada no termina la demo antes de tiempo", () => {
        // El navegador cree que ya pasó la hora; el servidor (desfase −20 min) dice que faltan 10.
        mock.timers.enable({ apis: ["Date", "setInterval"], now: VENCE_MS + 10 * MINUTO });
        const refs = { banda: {}, dialogoTerminada: dialogo() };
        const banda = conAlpine(demo(), tienda({ desfaseMs: -20 * MINUTO }), refs);
        banda.arrancar();
        assert.equal(banda.estado.fase, "normal");
        assert.equal(refs.dialogoTerminada.abierto, 0);
    });

    it("un 401 del servidor (evento demo-terminada) abre el aviso aunque el reloj no haya llegado", () => {
        const refs = { banda: {}, dialogoTerminada: dialogo() };
        const banda = conAlpine(demo(), tienda(), refs);
        banda.terminar();
        banda.terminar();
        assert.equal(refs.dialogoTerminada.abierto, 1);
    });

    it("el aviso no se cierra con Esc y, si el navegador lo cierra igual, se vuelve a abrir", () => {
        const refs = { banda: {}, dialogoTerminada: dialogo() };
        const banda = conAlpine(demo(), tienda(), refs);
        banda.terminar();
        let impedido = false;
        banda.impedirCierre({ preventDefault: () => { impedido = true; } });
        assert.equal(impedido, true);
        banda.alCerrar();
        assert.equal(refs.dialogoTerminada.abierto, 2);
    });

    it("«Probar otra demo» cierra la vieja, crea otra y entra a la lista con el saludo", async () => {
        const refs = { banda: {}, dialogoTerminada: dialogo() };
        const banda = conAlpine(demo(), tienda(), refs);
        banda.terminar();
        const pendiente = banda.probarOtra();
        assert.equal(banda.textoOtra, "Creando tu demo…");
        assert.equal(banda.ocupado, true);
        await pendiente;
        assert.deepEqual(navegador.pedidos, ["POST /api/v1/auth/logout", "POST /api/v1/auth/demo"]);
        assert.deepEqual(navegador.paginas, ["/"]);
        assert.equal(navegador.guardado["tareas:saludar"], "1");
        banda.alCerrar();
        assert.equal(refs.dialogoTerminada.abierto, 1, "al cambiar de página el aviso no se reabre");
    });

    it("«Probar otra demo» con 429 o 503: el mensaje sale en el aviso y los botones vuelven", async () => {
        for (const [status, mensaje] of [[429, "Ya creaste 5 demos en la última hora. Intenta de nuevo en 12 minutos."], [503, "La demo está llena en este momento. Intenta en unos minutos."]]) {
            instalarNavegador((url) => url.endsWith("/auth/demo") ? respuesta(status, { ok: false, mensaje }) : respuesta(401, { ok: false }));
            const banda = conAlpine(demo(), tienda(), { banda: {}, dialogoTerminada: dialogo() });
            await banda.probarOtra();
            assert.equal(banda.mensaje, mensaje);
            assert.equal(banda.hayMensaje, true);
            assert.equal(banda.ocupado, false);
            assert.equal(banda.textoOtra, "Probar otra demo");
            assert.deepEqual(navegador.paginas, []);
        }
    });

    it("«Volver al inicio» cierra la sesión que quede y va al inicio de sesión", async () => {
        instalarNavegador(() => respuesta(401, { ok: false, mensaje: "La demo terminó." }));
        const banda = conAlpine(demo(), tienda(), { banda: {}, dialogoTerminada: dialogo() });
        await banda.volverAlInicio();
        assert.deepEqual(navegador.pedidos, ["POST /api/v1/auth/logout"]);
        assert.deepEqual(navegador.eventos, [], "el 401 del logout no vuelve a abrir el aviso");
        assert.deepEqual(navegador.paginas, ["/login.html"]);
    });
});

describe("«Probar la demo» en login y registro (componentes/auth.js)", () => {
    afterEach(quitarNavegador);

    it("se deshabilita, dice «Creando tu demo…» y entra a la lista", async () => {
        instalarNavegador(() => respuesta(201, { ok: true, datos: {} }));
        const pantalla = login();
        const pendiente = pantalla.probarDemo();
        assert.equal(pantalla.creandoDemo, true);
        assert.equal(pantalla.textoBotonDemo, "Creando tu demo…");
        await pendiente;
        assert.deepEqual(navegador.pedidos, ["POST /api/v1/auth/demo"]);
        assert.deepEqual(navegador.paginas, ["/"]);
        assert.equal(pantalla.creandoDemo, true, "sigue deshabilitado mientras cambia de página");
    });

    it("409, 429 y 503 se muestran ahí mismo y el botón vuelve", async () => {
        for (const [status, mensaje] of [
            [409, "Ya tienes una sesión iniciada con tu cuenta. Cierra sesión para probar la demo."],
            [429, "Ya creaste 5 demos en la última hora. Intenta de nuevo en 12 minutos."],
            [503, "La demo está llena en este momento. Intenta en unos minutos."],
        ]) {
            instalarNavegador(() => respuesta(status, { ok: false, mensaje }));
            const pantalla = login();
            await pantalla.probarDemo();
            assert.equal(pantalla.mensajeDemo, mensaje, String(status));
            assert.equal(pantalla.hayMensajeDemo, true);
            assert.equal(pantalla.creandoDemo, false);
            assert.equal(pantalla.textoBotonDemo, "Probar la demo");
            assert.deepEqual(navegador.paginas, []);
        }
    });

    it("la ayuda usa la duración de la configuración", () => {
        const pantalla = login();
        pantalla.demoSegundos = 7200;
        assert.equal(pantalla.ayudaBotonDemo, "Sin correo ni contraseña. Una cuenta solo para ti, que se borra en 2 horas.");
    });

    it("en registro el botón y el panel nuevo salen solo con el registro cerrado y la demo encendida", () => {
        const casos = [["abierto", false, false], ["abierto", true, false], ["cerrado", false, false], ["cerrado", true, true], ["cargando", true, false]];
        for (const [estado, demoActiva, esperado] of casos) {
            const pantalla = registro();
            pantalla.registro = estado;
            pantalla.demoActiva = demoActiva;
            assert.equal(pantalla.demoEnRegistro, esperado, `${estado}, demo ${demoActiva}`);
            assert.equal(pantalla.panelNormal, !esperado);
        }
    });
});

describe("«Salir de la demo» (componentes/sesion.js)", () => {
    afterEach(quitarNavegador);

    it("con una cuenta real: «Cerrar sesión», sin modal", async () => {
        instalarNavegador(() => respuesta(200, { ok: true, mensaje: "Sesión cerrada." }));
        const refs = { dialogoSalirDemo: dialogo() };
        const barra = conAlpine(sesion(), tienda({ esDemo: false }), refs);
        assert.equal(barra.textoSalir, "Cerrar sesión");
        assert.equal(barra.popupSalir, null);
        await barra.salir({ currentTarget: {} });
        assert.equal(refs.dialogoSalirDemo.abierto, 0);
        assert.deepEqual(navegador.paginas, ["/login.html"]);
    });

    it("en la demo: pregunta antes, «Seguir en la demo» no sale y «Sí, salir» sí", async () => {
        instalarNavegador(() => respuesta(200, { ok: true, mensaje: "Sesión cerrada." }));
        const refs = { dialogoSalirDemo: dialogo() };
        const barra = conAlpine(sesion(), tienda(), refs);
        assert.equal(barra.textoSalir, "Salir de la demo");
        assert.equal(barra.popupSalir, "dialog");

        let enfocado = false;
        barra.salir({ currentTarget: { focus: () => { enfocado = true; } } });
        assert.equal(refs.dialogoSalirDemo.abierto, 1);
        assert.deepEqual(navegador.pedidos, [], "todavía no sale");
        barra.cancelarSalirDemo();
        barra.devolverFocoSalir();
        assert.equal(enfocado, true, "el foco vuelve al botón");
        assert.deepEqual(navegador.pedidos, []);

        barra.salir({ currentTarget: { focus() {} } });
        barra.confirmarSalirDemo();
        assert.equal(barra.textoSalir, "Saliendo…");
        await new Promise((r) => setImmediate(r));
        assert.deepEqual(navegador.pedidos, ["POST /api/v1/auth/logout"]);
        assert.deepEqual(navegador.paginas, ["/login.html"]);
    });
});

describe("Con la demo apagada las pantallas quedan como antes", () => {
    const leer = (pagina) => readFileSync(new URL(`../public/${pagina}`, import.meta.url), "utf8");

    it("todo lo de la demo nace oculto (x-cloak) y depende del servidor", () => {
        assert.match(leer("login.html"), /<div class="cuenta__demo" x-show="demoActiva" x-cloak>/);
        assert.match(leer("registro.html"), /<div class="cuenta__demo" x-show="demoEnRegistro" x-cloak>/);
        assert.match(leer("registro.html"), /<div x-show="demoEnRegistro" x-cloak>\s*<p class="cuenta__lema">Prueba Enfoque sin crear una cuenta\.<\/p>/);
        assert.match(leer("index.html"), /<div class="banda-demo" :class="claseBanda" x-ref="banda" x-show="esDemo" x-cloak>/);
    });

    it("el aviso «La demo terminó» no se cierra por fuera y «¿Salir de la demo?» sí (es una confirmación)", () => {
        const index = leer("index.html");
        const terminada = /<dialog[^>]*x-ref="dialogoTerminada"[^>]*>/.exec(index)[0];
        assert.doesNotMatch(terminada, /data-cierre-fuera/);
        assert.match(terminada, /role="alertdialog"/);
        assert.match(/<dialog[^>]*x-ref="dialogoSalirDemo"[^>]*>/.exec(index)[0], /data-cierre-fuera="cerrar"/);
    });
});
