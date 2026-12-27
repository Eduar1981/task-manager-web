// alertas.js — Sonido de la alarma, avisos del sistema y turno entre pestañas
// (iteración 11, parte B: RF-49; SDD §2.4). Todo es OPCIONAL: si algo falla, el aviso dentro
// de la página ya salió (RF-49) y aquí solo se devuelve false, sin errores en la consola.
//
// SONIDO (Web Audio API). Los navegadores no dejan sonar audio sin un gesto previo: el
// AudioContext nace «suspended» y solo arranca con un clic o una tecla. Por eso se crea dentro
// del primer gesto (escuchador en captura sobre document) y la barra ofrece «Activar sonido»
// mientras siga bloqueado, por ejemplo después de recargar.
// Las repeticiones se programan TODAS de una vez en el reloj del audio (start(cuando)): las
// reproduce el hilo de audio aunque la pestaña esté en segundo plano y sus temporizadores
// frenados. Para callar, se detienen todas.
//
// TURNO (Web Locks). Con dos pestañas abiertas, las dos ven llegar el cero. Cada una pide el
// candado «tareas:alarma» sin esperar (ifAvailable): la primera lo toma, anota el evento en
// localStorage y suena; las demás ven el candado ocupado o el evento ya anotado y no suenan.

import { gananciaDeVolumen, inicioRepeticiones } from "./pomodoro.js";

const ARCHIVOS = { trabajo: "/sonidos/fin-trabajo.wav", descanso: "/sonidos/fin-descanso.wav" };
const PERIODO_S = 3; // una repetición cada 3 s…
const MAXIMO_S = 30; // …durante 30 s como máximo (RF-49)

const ClaseAudio = typeof window !== "undefined" ? (window.AudioContext ?? window.webkitAudioContext) : undefined;
export const haySonido = typeof ClaseAudio === "function";
export const hayAvisosSistema = typeof window !== "undefined" && "Notification" in window;

let contexto = null;
const crudos = {}; // tipo → Promise<ArrayBuffer|null> (se descarga al cargar la página)
const buffers = {}; // tipo → Promise<AudioBuffer|null> (se decodifica cuando ya hay contexto)
let sonando = null; // { fuentes, ganancia, terminar }
let avisarEstado = () => {};
// Mientras el usuario tiene el botón o la tecla abajo, el cambio de estado espera: si la fila
// «Sonido bloqueado» desapareciera al presionar, lo que está debajo se correría antes de
// soltar y el clic se perdería (probado: «Saltar descanso» no respondía).
let presionando = false;
let avisoPendiente = false;
function avisar() {
    if (presionando) { avisoPendiente = true; return; }
    avisoPendiente = false;
    avisarEstado(estadoSonido());
}
function alPresionar() { presionando = true; }
function alSoltar() {
    // setTimeout 0: después del «click», que el navegador envía justo tras soltar.
    setTimeout(() => {
        presionando = false;
        if (avisoPendiente) avisar();
    }, 0);
}
const abiertas = new Map(); // etiqueta → Notification creada con `new Notification`

// ---------- Sonido ----------

/** «listo» (puede sonar), «bloqueado» (falta un gesto) o «sin-soporte». */
export function estadoSonido() {
    if (!haySonido) return "sin-soporte";
    return contexto?.state === "running" ? "listo" : "bloqueado";
}

/**
 * Prepara el sonido. `alCambiar(estado)` se llama cada vez que cambia el estado, para que la
 * barra muestre u oculte «Activar sonido».
 */
export function iniciarSonido(alCambiar) {
    avisarEstado = alCambiar;
    if (!haySonido) { alCambiar("sin-soporte"); return; }
    for (const [tipo, url] of Object.entries(ARCHIVOS)) {
        crudos[tipo] = fetch(url).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
    }
    // Eventos que el navegador cuenta como gesto del usuario (activan el audio).
    document.addEventListener("pointerdown", alPresionar, true);
    document.addEventListener("keydown", alPresionar, true);
    for (const nombre of ["pointerdown", "pointerup", "keydown", "touchend", "click"]) {
        document.addEventListener(nombre, () => activarSonido(), true);
    }
    for (const nombre of ["pointerup", "pointercancel", "keyup"]) document.addEventListener(nombre, alSoltar, true);
    alCambiar(estadoSonido());
}

/** Crea o reanuda el audio. Solo funciona dentro de un gesto; fuera de él no hace nada. */
export function activarSonido() {
    if (!haySonido || contexto?.state === "running") return;
    // Fuera de un gesto, crear el contexto solo dejaría una advertencia en la consola.
    if (navigator.userActivation && !navigator.userActivation.isActive) return;
    try {
        if (!contexto) {
            contexto = new ClaseAudio();
            contexto.addEventListener("statechange", avisar);
        }
        if (contexto.state !== "running") contexto.resume().catch(() => {});
    } catch {
        contexto = null;
    }
    avisar();
}

function buffer(tipo) {
    if (!contexto || !crudos[tipo]) return Promise.resolve(null);
    buffers[tipo] ??= crudos[tipo]
        .then((datos) => (datos ? contexto.decodeAudioData(datos.slice(0)) : null))
        .catch(() => null);
    return buffers[tipo];
}

/**
 * Suena la alarma de `tipo` («trabajo» o «descanso»). Con `repetir`, cada 3 s hasta 30 s.
 * Devuelve una promesa que se cumple cuando deja de sonar (por callar() o porque acabó):
 * mientras tanto, la pestaña conserva el turno.
 */
export async function sonar(tipo, { volumen, repetir = true }) {
    callar();
    if (estadoSonido() !== "listo") return false;
    const audio = await buffer(tipo);
    if (!audio || estadoSonido() !== "listo") return false;
    callar(); // por si otra llamada empezó mientras se decodificaba
    const ganancia = contexto.createGain();
    ganancia.gain.value = gananciaDeVolumen(volumen);
    ganancia.connect(contexto.destination);
    const desde = contexto.currentTime + 0.05;
    const inicios = repetir ? inicioRepeticiones(audio.duration, PERIODO_S, MAXIMO_S) : [0];
    const fuentes = inicios.map((t) => {
        const fuente = contexto.createBufferSource();
        fuente.buffer = audio;
        fuente.connect(ganancia);
        fuente.start(desde + t);
        return fuente;
    });
    return new Promise((resolver) => {
        let listo = false;
        const terminar = () => {
            if (listo) return;
            listo = true;
            if (sonando?.fuentes === fuentes) sonando = null;
            ganancia.disconnect();
            resolver(true);
        };
        fuentes.at(-1).addEventListener("ended", terminar); // también llega al detenerla
        sonando = { fuentes, ganancia, terminar };
    });
}

/** Detiene la alarma de esta pestaña (al responder el aviso en cualquier pestaña). */
export function callar() {
    if (!sonando) return;
    const { fuentes, terminar } = sonando;
    sonando = null;
    for (const fuente of fuentes) {
        try { fuente.stop(); } catch { /* ya había terminado */ }
    }
    terminar();
}

/** Si cambia el volumen mientras suena, se nota al instante. */
export function cambiarVolumenSonando(volumen) {
    if (sonando) sonando.ganancia.gain.value = gananciaDeVolumen(volumen);
}

// ---------- Avisos del sistema (Notification API) ----------

/** «default» (sin decidir), «granted», «denied» o «sin-soporte». */
export function permisoAvisos() {
    return hayAvisosSistema ? Notification.permission : "sin-soporte";
}

/** Solo se llama desde el clic en «Activar avisos»: nunca al abrir la página (SDD §2.4). */
export async function pedirPermisoAvisos() {
    if (!hayAvisosSistema) return "sin-soporte";
    try {
        return await Notification.requestPermission();
    } catch {
        return Notification.permission;
    }
}

async function registroServiceWorker() {
    try {
        return (await navigator.serviceWorker?.getRegistration()) ?? null;
    } catch {
        return null;
    }
}

/**
 * Muestra un aviso del sistema que se queda hasta que el usuario lo atienda. Se usa el
 * Service Worker si existe (en Android `new Notification` no está permitido) y así cualquier
 * pestaña puede cerrarlo después; si no, `new Notification`.
 */
export async function mostrarAvisoSistema(titulo, cuerpo, etiqueta) {
    if (permisoAvisos() !== "granted") return false;
    const opciones = { body: cuerpo, tag: etiqueta, lang: "es-CO", icon: "/img/logo.svg", requireInteraction: true };
    const registro = await registroServiceWorker();
    if (registro) {
        try {
            await registro.showNotification(titulo, opciones);
            return true;
        } catch { /* se intenta abajo */ }
    }
    try {
        const aviso = new Notification(titulo, opciones);
        aviso.addEventListener("click", () => { window.focus(); aviso.close(); });
        abiertas.set(etiqueta, aviso);
        return true;
    } catch {
        return false;
    }
}

/** Cierra el aviso del sistema de un evento (cuando se responde en la página). */
export async function cerrarAvisoSistema(etiqueta) {
    abiertas.get(etiqueta)?.close();
    abiertas.delete(etiqueta);
    const registro = await registroServiceWorker();
    try {
        (await registro?.getNotifications({ tag: etiqueta }))?.forEach((n) => n.close());
    } catch { /* nada que cerrar */ }
}

// ---------- Turno entre pestañas ----------

/**
 * Ejecuta `accion` en UNA sola pestaña por evento. `nombre` separa los turnos («alarma»,
 * «aviso-sistema»); `evento` es, por ejemplo, «trabajo:<uuid de la sesión>».
 * La pestaña que gana conserva el candado mientras dura `accion` (la alarma sonando).
 */
export async function conTurno(nombre, evento, accion) {
    const clave = `tareas:${nombre}`;
    const intentar = async (candado) => {
        if (candado === null) return false; // otra pestaña lo tiene ahora
        try {
            if (localStorage.getItem(clave) === evento) return false; // ya lo atendió otra
            localStorage.setItem(clave, evento);
        } catch { /* sin localStorage: se sigue, en el peor caso suenan dos */ }
        await accion();
        return true;
    };
    if (navigator.locks?.request) return navigator.locks.request(clave, { ifAvailable: true }, intentar);
    return intentar(true);
}
