// tarea.model.js — MODELO de tareas: el ÚNICO archivo que toca los datos (etapa 4).
//
// Regla MVC: nadie más lee ni modifica el arreglo `tareas`. El controlador
// pide lo que necesita llamando a estas funciones.
//
// ¿Por qué todas son `async` si el arreglo responde al instante?
// Porque en la etapa 6 el arreglo se cambia por MySQL, y consultar la base de
// datos SÍ tarda (es asíncrono). Si desde hoy el controlador usa `await`,
// en la etapa 6 solo se reescribe este archivo y el controlador no cambia.
//
// Comparación con PHP: es como una clase `TareaModel` con métodos que hacen
// los `SELECT/INSERT/UPDATE` con PDO; el controlador nunca escribe SQL.
//
// Las funciones devuelven COPIAS de las tareas, igual que haría una base de
// datos: si el controlador modifica el objeto recibido, el dato guardado no cambia.

import { randomUUID } from "node:crypto";

// Misma forma que la tabla `tareas` (03-sdd.md §4.2).
/** @typedef {{id:number, uuid:string, usuario_id:number, titulo:string, descripcion:string|null, prioridad:string, fecha_inicio:string, fecha_fin_estimada:string|null, completada:boolean, completada_en:Date|null, estado:"activo"|"inactivo", creado_en:Date, actualizado_en:Date|null}} Tarea */

/** @type {Tarea[]} */
const tareas = [];
let siguienteId = 1; // en MySQL: AUTO_INCREMENT

const copia = (tarea) => (tarea ? { ...tarea } : null);

/** Tarea activa del usuario, o undefined. Inexistente, inactiva y ajena dan lo mismo (RN-01, ADR-010). */
const buscarOriginal = (uuid, usuarioId) =>
    tareas.find((t) => t.uuid === uuid && t.usuario_id === usuarioId && t.estado === "activo");

/**
 * RF-18 (ADR-013): pendientes primero; luego por fecha fin estimada (las que no
 * tienen van al final de su grupo); luego por fecha de inicio; luego las más antiguas.
 * En la etapa 6 será el ORDER BY de la consulta.
 */
function compararTareas(a, b) {
    if (a.completada !== b.completada) return a.completada ? 1 : -1;
    if (a.fecha_fin_estimada !== b.fecha_fin_estimada) {
        if (a.fecha_fin_estimada === null) return 1;
        if (b.fecha_fin_estimada === null) return -1;
        return a.fecha_fin_estimada < b.fecha_fin_estimada ? -1 : 1;
    }
    if (a.fecha_inicio !== b.fecha_inicio) return a.fecha_inicio < b.fecha_inicio ? -1 : 1;
    return a.id - b.id;
}

/**
 * Texto para comparar sin mayúsculas ni tildes: "Tóner" → "toner".
 * normalize("NFD") separa la letra de su tilde ("ó" → "o" + "´") y el replace
 * borra las tildes sueltas. En MySQL lo hará la intercalación utf8mb4_unicode_ci.
 */
const sinTildes = (texto) => texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** RF-25: el texto aparece en el título o en la descripción. */
function coincide(tarea, buscar) {
    const texto = sinTildes(buscar);
    return sinTildes(tarea.titulo).includes(texto) || sinTildes(tarea.descripcion ?? "").includes(texto);
}

// Prioridad por importancia, no alfabética ("alta" < "baja" < "media" sería absurdo).
// En SQL: FIELD(prioridad, 'baja', 'media', 'alta').
const PESO_PRIORIDAD = { baja: 1, media: 2, alta: 3 };

/**
 * RF-26: un comparador por columna de la lista blanca del validador.
 * Cada uno devuelve negativo, 0 o positivo en orden ASCENDENTE.
 */
const COMPARADORES = {
    titulo: (a, b) => a.titulo.localeCompare(b.titulo, "es", { sensitivity: "base" }),
    prioridad: (a, b) => PESO_PRIORIDAD[a.prioridad] - PESO_PRIORIDAD[b.prioridad],
    fecha_fin_estimada: (a, b) => (a.fecha_fin_estimada < b.fecha_fin_estimada ? -1 : a.fecha_fin_estimada > b.fecha_fin_estimada ? 1 : 0),
};

/**
 * Comparador final: la columna elegida (si hay) y, en los empates, RF-18.
 * Las tareas sin fecha fin van al final en las DOS direcciones, por eso se
 * revisan antes de invertir con `desc`.
 */
function crearComparador(orden, dir) {
    if (!orden) return compararTareas;
    const signo = dir === "desc" ? -1 : 1;
    return (a, b) => {
        if (orden === "fecha_fin_estimada" && (a.fecha_fin_estimada === null) !== (b.fecha_fin_estimada === null)) {
            return a.fecha_fin_estimada === null ? 1 : -1;
        }
        return signo * COMPARADORES[orden](a, b) || compararTareas(a, b);
    };
}

/**
 * Lista paginada de las tareas activas del usuario (RF-11, RF-12, RF-18, RF-19, RF-25, RF-26).
 * En SQL: SELECT … WHERE usuario_id = ? AND estado = 'activo' [AND completada = ?]
 *         [AND (titulo LIKE ? OR descripcion LIKE ?)] ORDER BY … LIMIT ? OFFSET ?
 * @returns {Promise<{tareas: Tarea[], total: number}>}
 */
export async function listar(usuarioId, { completada, buscar, orden, dir, pagina, porPagina }) {
    const delUsuario = tareas
        .filter((t) => t.usuario_id === usuarioId && t.estado === "activo")
        .filter((t) => completada === undefined || t.completada === completada)
        .filter((t) => buscar === undefined || coincide(t, buscar))
        .sort(crearComparador(orden, dir));

    const inicio = (pagina - 1) * porPagina;
    return {
        tareas: delUsuario.slice(inicio, inicio + porPagina).map(copia),
        total: delUsuario.length,
    };
}

/**
 * Una tarea activa del usuario, o null.
 * @returns {Promise<Tarea|null>}
 */
export async function buscar(uuid, usuarioId) {
    return copia(buscarOriginal(uuid, usuarioId));
}

/**
 * Crea una tarea con los datos ya validados. El modelo pone los campos que
 * el cliente nunca envía: id, uuid, usuario, estado y fechas de control.
 * @returns {Promise<Tarea>}
 */
export async function crear(usuarioId, datos) {
    const tarea = {
        id: siguienteId++,
        uuid: randomUUID(),
        usuario_id: usuarioId,
        ...datos,
        completada: false, // RN-03: toda tarea nueva nace pendiente
        completada_en: null,
        estado: "activo", // explícito, aunque sea el valor por defecto (estándar BD §3)
        creado_en: new Date(),
        actualizado_en: null,
    };
    tareas.push(tarea);
    return copia(tarea);
}

/**
 * Aplica cambios ya validados a una tarea activa del usuario.
 * ADR-013: el cierre real (completada_en) se guarda al completar y se borra al reabrir.
 * @returns {Promise<Tarea|null>} la tarea actualizada, o null si no existe
 */
export async function actualizar(uuid, usuarioId, cambios) {
    const tarea = buscarOriginal(uuid, usuarioId);
    if (!tarea) return null;

    if (cambios.completada === true && !tarea.completada) tarea.completada_en = new Date();
    if (cambios.completada === false) tarea.completada_en = null;

    Object.assign(tarea, cambios);
    tarea.actualizado_en = new Date();
    return copia(tarea);
}

/**
 * Eliminación LÓGICA (ADR-010): la tarea queda con estado 'inactivo' y deja de verse.
 * En SQL: UPDATE tareas SET estado = 'inactivo' WHERE uuid = ? AND usuario_id = ? AND estado = 'activo'
 * @returns {Promise<boolean>} true si se inactivó, false si no existía
 */
export async function inactivar(uuid, usuarioId) {
    const tarea = buscarOriginal(uuid, usuarioId);
    if (!tarea) return false;

    tarea.estado = "inactivo";
    tarea.actualizado_en = new Date();
    return true;
}
