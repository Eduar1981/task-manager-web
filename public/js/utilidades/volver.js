// volver.js — Volver a la misma pantalla después de iniciar sesión (ADR-024).
//
// Si la sesión vence (o llega a su tope de 12 h) y la persona vuelve a entrar, regresa a la lista
// como la dejó: búsqueda, filtros, orden y página, que viven en la URL (RF-36). El pomodoro sigue
// solo: está en el servidor; y el descanso, en localStorage por usuario (RN-10).
//
// Se guarda en sessionStorage (solo esta pestaña) junto con el uuid: si entra OTRA persona en
// la misma pestaña, va al inicio y no a la pantalla de la anterior. Funciones puras: reciben el
// almacén, así se prueban en Node.

export const CLAVE_VOLVER = "tareas:volver";

/** Solo la página de la app con su búsqueda: nunca otra página ni otro sitio («//otro.com»). */
export function esRutaDeLaApp(ruta) {
    return typeof ruta === "string" && ruta.length <= 500 && /^\/(index\.html)?(\?[^#]*)?$/.test(ruta);
}

/** Anota dónde está la persona (la lista con su búsqueda). Sin usuario conocido, no anota. */
export function guardarPantalla(almacen, usuario, { pathname, search }) {
    const ruta = pathname + search;
    if (!usuario || !esRutaDeLaApp(ruta)) return;
    try {
        almacen.setItem(CLAVE_VOLVER, JSON.stringify({ usuario, ruta }));
    } catch { /* sin espacio o modo privado: al entrar irá al inicio */ }
}

/** A dónde ir después de iniciar sesión: la pantalla guardada de ESTE usuario, o el inicio. */
export function destinoTrasLogin(almacen, usuario) {
    try {
        const { usuario: guardado, ruta } = JSON.parse(almacen.getItem(CLAVE_VOLVER) ?? "null") ?? {};
        if (guardado && guardado === usuario && esRutaDeLaApp(ruta)) return ruta;
    } catch { /* dato dañado: al inicio */ }
    return "/";
}

/** «Cerrar sesión» a propósito: la próxima vez se empieza desde el inicio. */
export function olvidarPantalla(almacen) {
    try {
        almacen.removeItem(CLAVE_VOLVER);
    } catch { /* nada que olvidar */ }
}
