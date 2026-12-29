// frontend-pomodoro.test.js — Lógica del navegador SIN navegador (iteración 11, parte A).
// Las funciones de public/js/utilidades/ son puras (no tocan la página): se importan aquí
// igual que en el navegador, porque los dos usan ES Modules.
// Cubre: el temporizador (fin − ahora con el desfase, nunca restar segundos), los textos,
// la validación y el cuerpo del modal «Tomar tiempo» (RF-50, RF-51, ADR-021 §7) y el
// cierre de modales con clic por fuera (RF-38).
// Parte B: descansos, preferencias de sonido, repeticiones de la alarma y título de la pestaña.

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
    aTextos, calcularDesfase, cuerpoInicio, errorCampoConfig, erroresConfig, restanteMs, sonDistintos,
    textoCompletado, textoDuracion, textoReloj, textoRelojHablado, textoValores,
    gananciaDeVolumen, inicioRepeticiones, leerDescanso, leerPreferenciasSonido, textoBotonDescanso,
    textoDescansoTerminado, textoEstadoDescanso, textoTitulo,
} from "../public/js/utilidades/pomodoro.js";
import { alPresionar, alSoltar, sePuedeCerrarPorFuera } from "../public/js/utilidades/modales.js";

const LIMITES = {
    trabajo_minutos: { min: 1, max: 120 },
    descanso_minutos: { min: 1, max: 60 },
    descanso_largo_minutos: { min: 1, max: 60 },
    pomodoros_por_ciclo: { min: 2, max: 10 },
};
const FABRICA = { trabajo_minutos: 25, descanso_minutos: 5, descanso_largo_minutos: 15, pomodoros_por_ciclo: 4 };

describe("temporizador: fin menos ahora, corregido con la hora del servidor (RNF-22)", () => {
    it("el desfase corrige un reloj local adelantado 3 minutos", () => {
        // El servidor dice 10:00:00 (Colombia); este equipo cree que son 10:03:00,5 UTC-5.
        const servidor = "2026-12-26T10:00:00-05:00";
        const local = Date.parse("2026-12-26T10:03:00-05:00");
        const desfase = calcularDesfase(servidor, local, local + 1000); // la respuesta tardó 1 s
        // servidor + 0,5 s (segundos enteros) − mitad del viaje (local + 0,5 s) = −180 s
        assert.equal(desfase, -180_000);
        const fin = Date.parse("2026-12-26T10:25:00-05:00");
        // Al llegar la respuesta (1 s después de salir), en el servidor son las 10:00:01:
        // quedan 24 min 59 s, no los 21 min 59 s que daría el reloj adelantado.
        assert.equal(restanteMs(fin, desfase, local + 1000), 25 * 60_000 - 1000);
    });

    it("una pestaña dormida 10 min vuelve con el tiempo exacto (no cuenta intervalos)", () => {
        const fin = 1_000_000 + 25 * 60_000;
        assert.equal(restanteMs(fin, 0, 1_000_000), 25 * 60_000);
        assert.equal(restanteMs(fin, 0, 1_000_000 + 10 * 60_000), 15 * 60_000); // sin ningún tic entre medio
        assert.ok(restanteMs(fin, 0, fin + 5000) < 0, "pasado el fin da negativo");
    });

    it("el reloj redondea hacia arriba y nunca muestra negativos ni pasa de 59 s", () => {
        assert.equal(textoReloj(25 * 60_000), "25:00");
        assert.equal(textoReloj(18 * 60_000 + 41_200), "18:42");
        assert.equal(textoReloj(5_000), "0:05");
        assert.equal(textoReloj(0), "0:00");
        assert.equal(textoReloj(-3000), "0:00");
        assert.equal(textoReloj(65 * 60_000), "1:05:00"); // trabajo de hasta 120 min
    });

    it("el reloj hablado para el lector de pantalla", () => {
        assert.equal(textoRelojHablado(18 * 60_000 + 42_000), "18 minutos 42 segundos");
        assert.equal(textoRelojHablado(60_000), "1 minuto");
        assert.equal(textoRelojHablado(61_000), "1 minuto 1 segundo");
        assert.equal(textoRelojHablado(0), "0 segundos");
        assert.equal(textoRelojHablado(3_600_000), "1 hora");
    });
});

describe("textos del pomodoro (guía §5)", () => {
    it("duraciones como las escribe la guía", () => {
        assert.equal(textoDuracion(1500), "25 min");
        assert.equal(textoDuracion(378), "6 min 18 s");
        assert.equal(textoDuracion(45), "45 s");
        assert.equal(textoDuracion(3900), "1 h 5 min");
        assert.equal(textoDuracion(7200), "2 h");
    });

    it("aviso «Pomodoro completado» con la copia de la sesión (RF-49, RN-13)", () => {
        const sesion = {
            tarea: { titulo: "Pagar arriendo" }, duracion_segundos: 3000, completados_en_ciclo: 1,
            pomodoros_por_ciclo: 3, descanso_largo: false, descanso_minutos: 10,
        };
        assert.equal(textoCompletado(sesion),
            "50 min en «Pagar arriendo». Llevas 1 de 3 para el descanso largo. Te toca un descanso de 10 minutos.");
        assert.equal(textoCompletado({ ...sesion, duracion_segundos: 1500, completados_en_ciclo: 4, pomodoros_por_ciclo: 4, descanso_largo: true, descanso_minutos: 15 }),
            "25 min en «Pagar arriendo». Llevas 4 de 4 para el descanso largo. Te toca un descanso largo de 15 minutos.");
    });

    it("sin datos del ciclo (lo cerró otra pestaña) dice solo los minutos", () => {
        assert.equal(textoCompletado({ tarea: { titulo: "X" }, duracion_planeada_segundos: 60 }), "1 min en «X».");
    });
});

describe("modal «Tomar tiempo»: validación (RF-50), igual que el servidor", () => {
    it("acepta enteros dentro del límite, como texto del campo", () => {
        assert.equal(errorCampoConfig("25", LIMITES.trabajo_minutos), "");
        assert.equal(errorCampoConfig("1", LIMITES.trabajo_minutos), "");
        assert.equal(errorCampoConfig("120", LIMITES.trabajo_minutos), "");
        assert.equal(errorCampoConfig(" 30 ", LIMITES.trabajo_minutos), "");
    });

    for (const [valor, motivo] of [["0", "cero"], ["121", "pasa el máximo"], ["2.5", "decimal"], ["", "vacío"], ["-3", "negativo"], ["1e2", "notación científica"], [null, "null"]]) {
        it(`rechaza ${motivo} (${JSON.stringify(valor)}) con «Escribe un número entero de 1 a 120.»`, () => {
            assert.equal(errorCampoConfig(valor, LIMITES.trabajo_minutos), "Escribe un número entero de 1 a 120.");
        });
    }

    it("cada campo con su propio límite; devuelve solo los que fallan", () => {
        const errores = erroresConfig({ trabajo_minutos: "25", descanso_minutos: "61", descanso_largo_minutos: "15", pomodoros_por_ciclo: "1" }, LIMITES);
        assert.deepEqual(errores, {
            descanso_minutos: "Escribe un número entero de 1 a 60.",
            pomodoros_por_ciclo: "Escribe un número entero de 2 a 10.",
        });
    });
});

describe("modal «Tomar tiempo»: qué se envía al iniciar (RF-51, ADR-021 §7)", () => {
    const cargados = { trabajo_minutos: 40, descanso_minutos: 10, descanso_largo_minutos: 20, pomodoros_por_ciclo: 3 };

    it("sin cambios: cuerpo vacío (el servidor usa lo que aplica)", () => {
        assert.deepEqual(cuerpoInicio({ campos: aTextos(cargados), referencia: cargados, restablecido: false, guardarEn: "tarea" }), {});
    });

    it("con un cambio: los cuatro valores como números y dónde guardarlos, nunca segundos ni horas", () => {
        const campos = { ...aTextos(cargados), trabajo_minutos: "50" };
        const cuerpo = cuerpoInicio({ campos, referencia: cargados, restablecido: false, guardarEn: "todas" });
        assert.deepEqual(cuerpo, {
            configuracion: { trabajo_minutos: 50, descanso_minutos: 10, descanso_largo_minutos: 20, pomodoros_por_ciclo: 3 },
            guardar_en: "todas",
        });
    });

    it("restablecer los valores propios sin tocar más: { restablecer: true }", () => {
        const generales = { trabajo_minutos: 30, descanso_minutos: 5, descanso_largo_minutos: 15, pomodoros_por_ciclo: 4 };
        assert.deepEqual(cuerpoInicio({ campos: aTextos(generales), referencia: generales, restablecido: true, guardarEn: "tarea" }), { restablecer: true });
    });

    it("restablecer y después cambiar un valor: es un cambio normal", () => {
        const generales = { trabajo_minutos: 30, descanso_minutos: 5, descanso_largo_minutos: 15, pomodoros_por_ciclo: 4 };
        const campos = { ...aTextos(generales), descanso_minutos: "7" };
        const cuerpo = cuerpoInicio({ campos, referencia: generales, restablecido: true, guardarEn: "tarea" });
        assert.equal(cuerpo.guardar_en, "tarea");
        assert.equal(cuerpo.configuracion.descanso_minutos, 7);
        assert.equal(cuerpo.restablecer, undefined);
    });

    it("compara como números («025» es 25) y un campo vacío cuenta como cambio", () => {
        assert.equal(sonDistintos({ ...aTextos(FABRICA), trabajo_minutos: "025" }, FABRICA), false);
        assert.equal(sonDistintos({ ...aTextos(FABRICA), trabajo_minutos: "" }, FABRICA), true);
    });

    it("texto de «Restablecer valores»", () => {
        assert.equal(textoValores(FABRICA), "25, 5, 15 y 4");
    });
});

describe("cierre de modales con clic por fuera (RF-38, utilidades/modales.js)", () => {
    // Un <dialog> de mentira: rectángulo de (100, 100) a (500, 400).
    const modal = (modo, conCambios) => {
        const d = {
            tagName: "DIALOG", open: true, cerrado: 0,
            dataset: { cierreFuera: modo, ...(conCambios === undefined ? {} : { conCambios }) },
            getBoundingClientRect: () => ({ left: 100, top: 100, right: 500, bottom: 400 }),
            close() { this.cerrado++; this.open = false; },
        };
        return d;
    };
    const FUERA = { clientX: 20, clientY: 20 };
    const DENTRO = { clientX: 300, clientY: 250 };
    // El fondo (::backdrop) y el relleno del modal llegan con target = el <dialog>.
    const clic = (dialogo, desde, hasta, { boton = 0, targetInicio = dialogo } = {}) => {
        alPresionar({ target: targetInicio, button: boton, ...desde });
        alSoltar({ target: dialogo, ...hasta });
    };

    it("Más detalles y confirmaciones: un clic que empieza y termina fuera cierra (close, sin ejecutar nada)", () => {
        const d = modal("cerrar");
        clic(d, FUERA, FUERA);
        assert.equal(d.cerrado, 1);
    });

    it("seleccionar texto adentro y soltar afuera NO cierra", () => {
        const d = modal("cerrar");
        // El pointerdown cae en un texto del modal (target = el <p>), el click llega al <dialog>.
        clic(d, DENTRO, FUERA, { targetInicio: { tagName: "P" } });
        assert.equal(d.cerrado, 0);
        clic(d, DENTRO, FUERA); // o en el relleno del propio <dialog>
        assert.equal(d.cerrado, 0);
    });

    it("empezar afuera y soltar adentro tampoco cierra", () => {
        const d = modal("cerrar");
        clic(d, FUERA, DENTRO);
        assert.equal(d.cerrado, 0);
    });

    it("el botón derecho del ratón no cierra", () => {
        const d = modal("cerrar");
        clic(d, FUERA, FUERA, { boton: 2 });
        assert.equal(d.cerrado, 0);
    });

    it("un «click» del teclado (sin pointerdown) no cierra", () => {
        const d = modal("cerrar");
        alPresionar({ target: { tagName: "BODY" }, button: 0, ...FUERA }); // otro pointerdown cualquiera antes
        alSoltar({ target: d, clientX: 0, clientY: 0 });
        assert.equal(d.cerrado, 0);
    });

    it("formulario sin cambios: cierra; con cambios: no cierra (no se pierde lo escrito)", () => {
        const sinCambios = modal("formulario", "false");
        clic(sinCambios, FUERA, FUERA);
        assert.equal(sinCambios.cerrado, 1);
        const conCambios = modal("formulario", "true");
        clic(conCambios, FUERA, FUERA);
        assert.equal(conCambios.cerrado, 0);
    });

    it("un modal sin data-cierre-fuera no se cierra por fuera", () => {
        assert.equal(sePuedeCerrarPorFuera({ dataset: {} }), false);
        assert.equal(sePuedeCerrarPorFuera({ dataset: { cierreFuera: "cerrar" } }), true);
    });
});

// ---------- Parte B ----------

const TAREA = { id: "7b0f2c9e-1111-4c1d-9e5a-000000000001", titulo: "Pagar arriendo" };

describe("descansos (RF-49, RN-10, RN-12)", () => {
    it("el botón del aviso dice el descanso que toca, corto o largo, con la copia de la sesión", () => {
        assert.equal(textoBotonDescanso({ descanso_minutos: 5, descanso_largo: false }), "Iniciar descanso (5 min)");
        assert.equal(textoBotonDescanso({ descanso_minutos: 15, descanso_largo: true }), "Iniciar descanso largo (15 min)");
        assert.equal(textoBotonDescanso({ descanso_minutos: 10, descanso_largo: false }), "Iniciar descanso (10 min)");
    });

    it("la barra y el aviso del descanso", () => {
        assert.equal(textoEstadoDescanso({ minutos: 5, largo: false }), "Descanso · 5 min");
        assert.equal(textoEstadoDescanso({ minutos: 15, largo: true }), "Descanso largo · 15 min");
        assert.equal(textoDescansoTerminado({ minutos: 5, largo: false, tarea: TAREA }), "Se acabó tu descanso de 5 min. ¿Sigues con «Pagar arriendo»?");
        assert.equal(textoDescansoTerminado({ minutos: 15, largo: true, tarea: TAREA }), "Se acabó tu descanso largo de 15 min. ¿Sigues con «Pagar arriendo»?");
    });

    it("el descanso guardado en localStorage se recupera solo si tiene la forma esperada", () => {
        const bueno = { id: "s1-descanso", fin: 1_800_000_000_000, minutos: 5, largo: false, tarea: TAREA, extra: "se ignora" };
        assert.deepEqual(leerDescanso(JSON.stringify(bueno)), { id: "s1-descanso", fin: 1_800_000_000_000, minutos: 5, largo: false, tarea: TAREA });
        assert.equal(leerDescanso("no es json"), null);
        assert.equal(leerDescanso(null), null);
        assert.equal(leerDescanso(JSON.stringify({ ...bueno, minutos: 0 })), null);
        assert.equal(leerDescanso(JSON.stringify({ ...bueno, minutos: 61 })), null);
        assert.equal(leerDescanso(JSON.stringify({ ...bueno, fin: "mañana" })), null);
        assert.equal(leerDescanso(JSON.stringify({ ...bueno, tarea: { id: 5 } })), null);
    });
});

describe("aviso «Pomodoro completado» con un descanso de 1 minuto", () => {
    it("dice «1 minuto», no «1 minutos»", () => {
        const sesion = { duracion_segundos: 60, tarea: TAREA, completados_en_ciclo: 1, pomodoros_por_ciclo: 4, descanso_minutos: 1, descanso_largo: false };
        assert.equal(textoCompletado(sesion), "1 min en «Pagar arriendo». Llevas 1 de 4 para el descanso largo. Te toca un descanso de 1 minuto.");
    });
});

describe("sonido (RF-49)", () => {
    it("volumen y «Silenciar» se leen con valores de fábrica si faltan o están dañados", () => {
        assert.deepEqual(leerPreferenciasSonido(null), { volumen: 70, silenciado: false });
        assert.deepEqual(leerPreferenciasSonido("{roto"), { volumen: 70, silenciado: false });
        assert.deepEqual(leerPreferenciasSonido(JSON.stringify({ volumen: 40, silenciado: true })), { volumen: 40, silenciado: true });
        assert.deepEqual(leerPreferenciasSonido(JSON.stringify({ volumen: 250, silenciado: "sí" })), { volumen: 100, silenciado: false });
        assert.deepEqual(leerPreferenciasSonido(JSON.stringify({ volumen: -3 })), { volumen: 0, silenciado: false });
        assert.equal(leerPreferenciasSonido(JSON.stringify({ volumen: 43 })).volumen, 45); // de 5 en 5
    });

    it("el volumen sigue una curva al cuadrado: 0 calla, 100 es el máximo", () => {
        assert.equal(gananciaDeVolumen(0), 0);
        assert.equal(gananciaDeVolumen(100), 1);
        assert.equal(gananciaDeVolumen(50), 0.25);
        assert.equal(gananciaDeVolumen(130), 1);
    });

    it("la alarma se repite cada 3 s y nunca pasa de 30 s", () => {
        const inicios = inicioRepeticiones(1.45);
        assert.deepEqual(inicios, [0, 3, 6, 9, 12, 15, 18, 21, 24, 27]);
        assert.ok(inicios.at(-1) + 1.45 <= 30);
        assert.deepEqual(inicioRepeticiones(2.5, 10, 30), [0, 10, 20]);
        assert.deepEqual(inicioRepeticiones(31), []); // un sonido más largo que el máximo no se programa
    });
});

describe("título de la pestaña (RF-48)", () => {
    const base = "Mis tareas · Enfoque";
    it("muestra la cuenta regresiva del trabajo y del descanso", () => {
        assert.equal(textoTitulo({ activo: {}, restante: 18 * 60_000 + 42_000, base }), "18:42 · Enfoque");
        assert.equal(textoTitulo({ descanso: {}, restante: 4 * 60_000 + 59_000, base }), "Descanso 4:59 · Enfoque");
    });
    it("con un aviso abierto dice cuál, y sin nada en curso vuelve al título normal", () => {
        assert.equal(textoTitulo({ aviso: { titulo: "Pomodoro completado" }, activo: null, restante: 0, base }), "Pomodoro completado · Enfoque");
        assert.equal(textoTitulo({ aviso: null, activo: null, descanso: null, restante: 0, base }), base);
    });
});
