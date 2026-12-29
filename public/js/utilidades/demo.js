// demo.js — Textos y tiempos de la demo en el navegador (iteración 9, paso 5, guía §5).
//
// Funciones puras, sin DOM ni Alpine: se prueban en Node (tests/frontend-demo.test.js), como
// utilidades/pomodoro.js. Los componentes (auth.js, componentes/demo.js) solo las llaman.

const MINUTO_MS = 60 * 1000;

/** La banda avisa cuando faltan 5 minutos o menos (pedido de Eduar, paso 5). */
export const AVISO_MS = 5 * MINUTO_MS;

const plural = (n, una, varias) => `${n} ${n === 1 ? una : varias}`;

/** «a la 1:34 p. m.» (la una) y «a las 3:45 p. m.» (las demás horas). */
const aLaHora = (hora) => (hora.startsWith("1:") ? `a la ${hora}` : `a las ${hora}`);

/** Cierra la frase con punto, sin repetirlo: «… a las 3:45 p. m.» ya termina en punto. */
const conPunto = (frase) => (frase.endsWith(".") ? frase : `${frase}.`);

/**
 * Duración de la demo en palabras, para la ayuda del botón: 7200 → «2 horas», 1800 → «30 minutos»,
 * 5400 → «1 hora y 30 minutos». Sale de GET /configuracion (DEMO_DURACION), nunca escrita a mano.
 */
export function textoDuracion(segundos) {
    const minutos = Math.round(segundos / 60);
    const horas = Math.floor(minutos / 60);
    const resto = minutos % 60;
    if (horas === 0) return plural(resto, "minuto", "minutos");
    if (resto === 0) return plural(horas, "hora", "horas");
    return `${plural(horas, "hora", "horas")} y ${plural(resto, "minuto", "minutos")}`;
}

/** La ayuda debajo de «Probar la demo». Sin la duración (la consulta falló), sin la cifra. */
export function ayudaDemo(segundos) {
    const cuando = segundos ? ` en ${textoDuracion(segundos)}` : " después de un rato";
    return `Sin correo ni contraseña. Una cuenta solo para ti, que se borra${cuando}.`;
}

/**
 * La hora de «Todo se borra a las 3:45 p. m.». El servidor envía vence_en en hora de Colombia
 * («2026-12-28T15:45:00-05:00»): se lee del texto, sin Date ni la zona del navegador (RNF-23).
 */
export function horaDeVencimiento(venceEn) {
    const partes = /T(\d{2}):(\d{2})/.exec(venceEn ?? "");
    if (!partes) return "";
    const hora = Number(partes[1]);
    const en12 = hora % 12 === 0 ? 12 : hora % 12;
    // Espacios que no se parten (\u00a0): «p. m.» nunca queda sola en otra línea.
    return `${en12}:${partes[2]}\u00a0${hora < 12 ? "a.\u00a0m." : "p.\u00a0m."}`;
}

/**
 * ¿En qué momento de la demo estamos? `ahoraMs` es la hora del SERVIDOR (Date.now() + desfase):
 * un reloj del navegador adelantado no debe terminar la demo antes de tiempo.
 * @returns {{ fase: "normal" | "aviso" | "terminada", minutos: number }}
 *   minutos: los que faltan, redondeados hacia arriba (con 30 s, «1 minuto»)
 */
export function faseDemo(venceMs, ahoraMs) {
    const faltan = venceMs - ahoraMs;
    if (!(faltan > 0)) return { fase: "terminada", minutos: 0 };
    return { fase: faltan <= AVISO_MS ? "aviso" : "normal", minutos: Math.ceil(faltan / MINUTO_MS) };
}

/**
 * Lo que dice la banda: la versión larga desde tableta y la corta en el celular.
 * @returns {{ largo: string, corto: string }}
 */
export function textosBanda({ fase, minutos }, hora) {
    const borra = conPunto(`Todo se borra ${aLaHora(hora)}`);
    const seBorra = conPunto(`Se borra ${aLaHora(hora)}`);
    if (fase === "aviso") {
        const quedan = minutos === 1 ? "Queda 1 minuto" : `Quedan ${minutos} minutos`;
        return {
            largo: `${quedan} de demo. No escribas datos reales. ${borra}`,
            corto: `${minutos === 1 ? "Queda 1 min" : `Quedan ${minutos} min`} de demo. ${seBorra}`,
        };
    }
    return {
        largo: `Estás en la demo. No escribas datos reales. ${borra}`,
        corto: `Demo: sin datos reales. ${seBorra}`,
    };
}

/** Lo que oye el lector de pantalla UNA vez, al entrar en los últimos 5 minutos. */
export function anuncioAviso(minutos, hora) {
    return `${minutos === 1 ? "Queda 1 minuto" : `Quedan ${minutos} minutos`} de demo. ${conPunto(`Todo se borra ${aLaHora(hora)}`)}`;
}
