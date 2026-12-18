// api.js — Cliente de la API para el navegador (SDD §2.4).
// Es el ÚNICO archivo del frontend que usa fetch: los componentes piden datos
// llamando a estas funciones, igual que el controlador le pide datos al modelo.
//
// fetch devuelve una Promesa: con `await` el código espera la respuesta SIN
// congelar la página (el navegador sigue respondiendo a clics y teclas).
// En PHP el navegador esperaba a que el servidor armara TODO el HTML; aquí la
// página ya está cargada y solo viajan datos en JSON.

const BASE = "/api/v1";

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
 */
async function pedir(ruta, opciones = {}) {
    let respuesta;
    try {
        respuesta = await fetch(BASE + ruta, { headers: { Accept: "application/json" }, ...opciones });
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

    if (!respuesta.ok || !cuerpo?.ok) {
        // Etapa 7: aquí un 401 llevará a login.html (RF-35).
        throw new ErrorApi(respuesta.status, cuerpo?.mensaje ?? "Algo salió mal. Intenta de nuevo en un momento.", cuerpo?.errores);
    }
    return cuerpo;
}

/** Envía un objeto como JSON (POST y PATCH). */
function enviarJson(metodo, ruta, datos) {
    return pedir(ruta, {
        method: metodo,
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify(datos),
    });
}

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
