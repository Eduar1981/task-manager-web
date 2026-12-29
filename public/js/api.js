// api.js — Cliente de la API para el navegador (SDD §2.4).
// Es el ÚNICO archivo del frontend que usa fetch: los componentes piden datos
// llamando a estas funciones, igual que el controlador le pide datos al modelo.
//
// fetch devuelve una Promesa: con `await` el código espera la respuesta SIN
// congelar la página (el navegador sigue respondiendo a clics y teclas).
// En PHP el navegador esperaba a que el servidor armara TODO el HTML; aquí la
// página ya está cargada y solo viajan datos en JSON.

const BASE = "/api/v1";

// Etapa 7 (ADR-014): el token CSRF viaja en la cookie csrf_token (legible por
// JavaScript) y se copia en esta cabecera en cada POST, PATCH y DELETE.
const METODOS_QUE_CAMBIAN = new Set(["POST", "PATCH", "PUT", "DELETE"]);

/** Valor de una cookie del sitio, o "" (document.cookie es "a=1; b=2"). */
function leerCookie(nombre) {
    const par = document.cookie.split("; ").find((c) => c.startsWith(`${nombre}=`));
    return par ? decodeURIComponent(par.slice(nombre.length + 1)) : "";
}

// ADR-024: hora de la última respuesta del servidor a una petición con sesión. Cada una renueva
// la sesión allá; el reloj del pomodoro la usa para no pedir de más (utilidades/sesion-viva.js).
let ultimaRespuestaMs = Date.now();
export function ultimaActividad() { return ultimaRespuestaMs; }

/** Sale de la app hacia una página (401, 403): la API ya no deja seguir. */
function irA(pagina) {
    window.location.assign(pagina);
    // Una promesa que nunca termina: el código que esperaba la respuesta no sigue
    // (ni muestra un aviso de error) mientras el navegador cambia de página.
    return new Promise(() => {});
}

// Demo (iteración 9, paso 5): en una cuenta demo, un 401 no lleva a la página «Tu sesión expiró»
// sino al aviso «La demo terminó» de la propia app (componentes/demo.js), que ofrece otra demo.
// sesion.js lo enciende cuando /auth/me dice es_demo: true.
let modoDemo = false;
export function activarModoDemo() { modoDemo = true; }

/** En la demo, el 401 avisa a la página con un evento y no sigue (como irA). */
function demoTerminada() {
    window.dispatchEvent(new CustomEvent("demo-terminada"));
    return new Promise(() => {});
}

/** Texto del 401 cuando la pantalla lo muestra en vez de ir a la página 401. */
export const SESION_VENCIDA = "Tu sesión venció. Inicia sesión de nuevo para descargar tus tiempos.";

/** Error con la forma de nuestra API: { status, mensaje, errores }. */
export class ErrorApi extends Error {
    constructor(status, mensaje, errores = null) {
        super(mensaje);
        this.status = status;
        this.errores = errores;
    }
}

/**
 * Hace la petición y devuelve el cuerpo { ok, mensaje, datos, meta }.
 * Si la API responde ok:false, o no hay conexión, lanza ErrorApi con un mensaje
 * para mostrar al usuario (nunca un detalle técnico).
 *
 * Etapa 7:
 *   - 401 (sesión vencida o inválida) → página 401 "Tu sesión expiró" (RF-35).
 *     En login y registro NO: ahí un 401 es "correo o contraseña incorrectos".
 *     Con { avisarSesion: true } (modal «Exportar tiempos», paso 4) tampoco: se lanza
 *     ErrorApi(401) con SESION_VENCIDA y el modal lo muestra, con lo elegido a la vista.
 *   - 403 (token CSRF) → se pide un token nuevo con /auth/me y se reintenta UNA vez;
 *     si vuelve a fallar, página 403.
 */
async function pedir(ruta, opciones = {}, { publica = false, reintento = false, avisarSesion = false, conDesfase = false } = {}) {
    const metodo = (opciones.method ?? "GET").toUpperCase();
    const headers = { Accept: "application/json", ...opciones.headers };
    if (METODOS_QUE_CAMBIAN.has(metodo)) {
        const csrf = leerCookie("csrf_token");
        if (csrf) headers["X-CSRF-Token"] = csrf;
    }

    let respuesta;
    const salida = Date.now();
    try {
        respuesta = await fetch(BASE + ruta, { ...opciones, headers });
    } catch {
        // fetch solo falla así cuando no llega al servidor (sin red, servidor apagado).
        throw new ErrorApi(0, "No pudimos conectarnos. Revisa tu conexión e intenta de nuevo.");
    }

    let cuerpo = null;
    try {
        cuerpo = await respuesta.json();
    } catch {
        // La respuesta no era JSON (ej. un proxy devolvió HTML).
    }

    if (!publica && respuesta.status === 401) {
        if (modoDemo) return demoTerminada();
        if (avisarSesion) throw new ErrorApi(401, SESION_VENCIDA);
        return irA("/errores/401.html");
    }
    if (!publica && respuesta.status === 403) {
        if (!reintento) {
            await fetch(BASE + "/auth/me", { headers: { Accept: "application/json" } }).catch(() => {});
            return pedir(ruta, opciones, { publica, reintento: true });
        }
        return irA("/errores/403.html");
    }

    if (!publica && respuesta.status < 500) ultimaRespuestaMs = Date.now(); // la sesión se renovó (ADR-024)

    if (!respuesta.ok || !cuerpo?.ok) {
        throw new ErrorApi(respuesta.status, cuerpo?.mensaje ?? "Algo salió mal. Intenta de nuevo en un momento.", cuerpo?.errores);
    }
    if (conDesfase) {
        // Cuánto va adelantado (o atrasado) el reloj del servidor respecto al de este navegador,
        // con la cabecera Date de la respuesta (segundos enteros: se suma medio segundo) y la
        // mitad del viaje de la petición, como el pomodoro (SDD §2.4). Sin cabecera, 0.
        const servidor = Date.parse(respuesta.headers.get("Date") ?? "");
        const desfaseMs = Number.isNaN(servidor) ? 0 : servidor + 500 - (salida + Date.now()) / 2;
        return { ...cuerpo, desfaseMs };
    }
    return cuerpo;
}

/** Envía un objeto como JSON (POST y PATCH). */
function enviarJson(metodo, ruta, datos, ajustes) {
    return pedir(ruta, {
        method: metodo,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
    }, ajustes);
}

// ---------- Configuración pública (RF-53, ADR-023) ----------

/** GET /configuracion: { registro_abierto, demo_activa, demo_duracion_segundos }. Público, sin sesión. */
export function configuracionPublica() {
    return pedir("/configuracion", {}, { publica: true });
}

// ---------- Cuenta (etapa 7, RF-01 a RF-08) ----------

/** POST /auth/registro. Público: un 401 o 429 se muestran en el formulario. */
export function registrarse(datos) {
    return enviarJson("POST", "/auth/registro", datos, { publica: true });
}

/** POST /auth/login: el servidor responde con las cookies de sesión y CSRF. */
export function iniciarSesion(correo, password) {
    return enviarJson("POST", "/auth/login", { correo, password }, { publica: true });
}

/**
 * POST /auth/demo (RF-55): crea la demo y deja la sesión iniciada. Público: un 409, 429 o 503
 * se muestran junto al botón. Sin cuerpo, pero con Content-Type JSON (el servidor lo exige).
 */
export function crearDemo() {
    return enviarJson("POST", "/auth/demo", {}, { publica: true });
}

/**
 * «Volver al inicio» desde «La demo terminó»: cierra la sesión que quede (si el reloj del
 * navegador se adelantó, la cookie todavía sirve) sin que un 401 abra otra vez el aviso.
 */
export function salirDeDemoTerminada() {
    return pedir("/auth/logout", { method: "POST" }, { publica: true }).catch(() => {});
}

/** POST /auth/logout (lleva el token CSRF, como todo lo que cambia algo). */
export function cerrarSesion() {
    return pedir("/auth/logout", { method: "POST" });
}

/**
 * GET /auth/me: quién inició sesión (y repone el token CSRF si falta). Desde el paso 5 de la
 * demo trae también desfaseMs: la banda cuenta el tiempo con el reloj del servidor.
 */
export function usuarioActual() {
    return pedir("/auth/me", {}, { conDesfase: true });
}

/** Renueva la sesión mientras corre un pomodoro o un descanso (ADR-024): GET /auth/me. */
export function mantenerSesion() {
    return pedir("/auth/me");
}

// ---------- Tareas ----------

/** POST /tareas (RF-10). */
export function crearTarea(datos) {
    return enviarJson("POST", "/tareas", datos);
}

/** PATCH /tareas/{id} con los campos editados (RF-14). */
export function editarTarea(id, datos) {
    return enviarJson("PATCH", `/tareas/${encodeURIComponent(id)}`, datos);
}

/** PATCH /tareas/{id} con { completada } (RF-15). */
export function cambiarCompletada(id, completada) {
    return enviarJson("PATCH", `/tareas/${encodeURIComponent(id)}`, { completada });
}

/** DELETE /tareas/{id}: eliminación lógica (RF-16). */
export function eliminarTarea(id) {
    return pedir(`/tareas/${encodeURIComponent(id)}`, { method: "DELETE" });
}

/**
 * GET /tareas con filtros, búsqueda, orden y paginación (RF-11, RF-12, RF-19, RF-25, RF-26).
 * Solo envía los parámetros que tienen valor.
 */
export function listarTareas({ completada, buscar, orden, dir, pagina, porPagina }) {
    const parametros = new URLSearchParams();
    if (completada !== "") parametros.set("completada", completada);
    if (buscar.trim() !== "") parametros.set("buscar", buscar.trim());
    if (orden !== "") {
        parametros.set("orden", orden);
        parametros.set("dir", dir);
    }
    parametros.set("pagina", String(pagina));
    parametros.set("por_pagina", String(porPagina));
    return pedir(`/tareas?${parametros}`);
}

// ---------- Pomodoro (iteración 11, RF-40 a RF-51) ----------
// RN-07: el navegador nunca manda horas ni segundos; solo la configuración en minutos.

/** GET /tareas/{id}/configuracion-pomodoro: valores, origen, generales, fábrica y límites (RF-50). */
export function configuracionPomodoro(tareaId) {
    return pedir(`/tareas/${encodeURIComponent(tareaId)}/configuracion-pomodoro`);
}

/**
 * POST /tareas/{id}/pomodoros (RF-40, RF-51). `cuerpo` es {} (sin cambios),
 * { configuracion, guardar_en } o { restablecer: true }.
 */
export function iniciarPomodoro(tareaId, cuerpo = {}) {
    return enviarJson("POST", `/tareas/${encodeURIComponent(tareaId)}/pomodoros`, cuerpo);
}

/** GET /pomodoros/activo: el pomodoro en curso o null, y meta.cerrado si se cerró uno vencido (RF-42, RF-43). */
export function pomodoroActivo() {
    return pedir("/pomodoros/activo");
}

/** POST /pomodoros/{id}/terminar (RF-44). */
export function terminarPomodoro(sesionId) {
    return pedir(`/pomodoros/${encodeURIComponent(sesionId)}/terminar`, { method: "POST" });
}

// ---------- Exportar tiempos (iteración 11, paso 4: RF-46, RF-47, ADR-020) ----------

const parametrosRango = ({ desde, hasta }) => new URLSearchParams({ desde, hasta });

/** GET /pomodoros con por_pagina=1: solo interesa meta.total y meta.total_segundos (RF-47). */
export function resumenTiempos(rango) {
    const parametros = parametrosRango(rango);
    parametros.set("por_pagina", "1");
    return pedir(`/pomodoros?${parametros}`, {}, { avisarSesion: true });
}

/**
 * GET /pomodoros/exportar: el ARCHIVO, no el sobre { ok, datos } (ADR-020). Se pide con fetch
 * y no con un enlace directo, para que un 400 o un 401 se muestren en el modal en vez de dejar
 * al usuario frente a un JSON crudo. Devuelve { archivo: Blob, cabecera } (Content-Disposition).
 * Los errores llegan en JSON, como en toda la API, y se lanzan como ErrorApi.
 */
export async function descargarTiempos({ formato, desde, hasta }) {
    const parametros = parametrosRango({ desde, hasta });
    parametros.set("formato", formato);
    let respuesta;
    try {
        respuesta = await fetch(`${BASE}/pomodoros/exportar?${parametros}`, {
            headers: { Accept: formato === "csv" ? "text/csv, application/json" : "application/json" },
        });
    } catch {
        throw new ErrorApi(0, "No pudimos conectarnos. Revisa tu conexión e intenta de nuevo.");
    }
    if (respuesta.status === 401) {
        if (modoDemo) return demoTerminada();
        throw new ErrorApi(401, SESION_VENCIDA);
    }
    if (!respuesta.ok) {
        const cuerpo = await respuesta.json().catch(() => null);
        throw new ErrorApi(respuesta.status, cuerpo?.mensaje ?? "No pudimos preparar el archivo. Intenta de nuevo en un momento.", cuerpo?.errores);
    }
    return { archivo: await respuesta.blob(), cabecera: respuesta.headers.get("Content-Disposition") };
}
