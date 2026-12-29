// sw.js — Service Worker de Enfoque (P-08 "Sin conexión", ADR-017).
//
// Un Service Worker es un archivo JavaScript que el navegador instala aparte de
// la página y que se pone EN MEDIO de cada petición (evento "fetch"). Puede dejarla
// pasar al servidor o responder él mismo con algo que guardó antes (Cache Storage).
//
// Aquí solo hace una cosa: si NO hay internet y el usuario abre o recarga una
// página, responde con nuestra página "Sin conexión" en vez del dinosaurio de Chrome.
// Con internet todo va al servidor como siempre ("red primero"): nunca se muestran
// archivos viejos.
//
// Vive en la raíz (/sw.js) para poder atender todas las direcciones del sitio.
// Al cambiar la lista de archivos O alguno de ellos, sube VERSION: así se borra la copia anterior.
// tests/service-worker.test.js guarda la huella de cada versión y falla si se olvida.

const VERSION = "tareas-sin-conexion-v8"; // v8 (guía 1.20): logo y favicon de Enfoque
const PAGINA_SIN_CONEXION = "/errores/sin-conexion.html";

// Lo mínimo para dibujar la página sin conexión con la identidad de Enfoque.
const ARCHIVOS = [
    PAGINA_SIN_CONEXION,
    "/css/tokens.css",
    "/css/estilos.css",
    "/img/logo.svg",
    "/img/favicon.svg",
    "/fonts/inter-latin-400-normal.woff2",
    "/fonts/inter-latin-500-normal.woff2",
    "/fonts/inter-latin-600-normal.woff2",
    "/fonts/inter-latin-700-normal.woff2",
];

// 1. install: se descarga y guarda la copia (una sola vez por versión).
self.addEventListener("install", (evento) => {
    evento.waitUntil(
        caches.open(VERSION)
            .then((cache) => cache.addAll(ARCHIVOS))
            .then(() => self.skipWaiting()), // la versión nueva entra sin esperar a cerrar pestañas
    );
});

// 2. activate: se borran las copias de versiones anteriores.
self.addEventListener("activate", (evento) => {
    evento.waitUntil(
        caches.keys()
            .then((nombres) => Promise.all(nombres.filter((n) => n !== VERSION).map((n) => caches.delete(n))))
            .then(() => self.clients.claim()), // empieza a atender las pestañas ya abiertas
    );
});

// 3. fetch: red primero; solo si la red falla se usa la copia.
self.addEventListener("fetch", (evento) => {
    const peticion = evento.request;
    if (peticion.method !== "GET") return; // POST, PATCH, DELETE: siempre al servidor

    const esPagina = peticion.mode === "navigate"; // el usuario abrió o recargó una dirección
    const ruta = new URL(peticion.url).pathname;
    const esArchivoGuardado = ARCHIVOS.includes(ruta);
    if (!esPagina && !esArchivoGuardado) return; // la API y lo demás: el navegador normal

    evento.respondWith(
        fetch(peticion).catch(async () => {
            // Sin red: la página sin conexión, o el CSS/fuente/logo que ella necesita.
            const copia = await caches.match(esPagina ? PAGINA_SIN_CONEXION : peticion);
            return copia ?? Response.error();
        }),
    );
});

// 4. notificationclick (iteración 11, parte B): al pulsar el aviso del sistema «Pomodoro
// completado» o «Descanso terminado», se trae al frente la pestaña de Enfoque (o se abre una).
// El aviso dentro de la página ya está ahí esperando la respuesta.
self.addEventListener("notificationclick", (evento) => {
    evento.notification.close();
    evento.waitUntil(
        self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((pestanas) => {
            const deTareas = pestanas.find((p) => ["/", "/index.html"].includes(new URL(p.url).pathname));
            return deTareas ? deTareas.focus() : self.clients.openWindow("/");
        }),
    );
});
