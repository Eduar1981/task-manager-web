// cierre.js — Cierre ordenado del servidor con SIGTERM (revisión antes de la 1.0.0).
//
// Cuando Hostinger reinicia la Web App (al desplegar o al cambiar una variable), le manda al
// proceso la señal SIGTERM: «termina, por favor». Si nadie la atiende, Node se cierra en seco:
// una petición a medio responder se corta y una transacción de la limpieza queda a medias
// (la base la deshace, pero la persona ve un error). Con este cierre:
//   1. el servidor deja de aceptar conexiones nuevas;
//   2. las peticiones en curso terminan de responderse;
//   3. la limpieza de demos se detiene, esperando la vuelta que esté corriendo;
//   4. se cierra el pool de conexiones a la base;
//   5. el proceso sale con código 0.
// Si algo se queda colgado, a los CIERRE_MAXIMO_MS se cortan las conexiones y sale con código 1:
// el reinicio nunca espera para siempre.
//
// En PHP no hace falta: cada petición es un proceso corto de Apache o PHP-FPM, y es el propio
// Apache el que espera a que terminen («graceful restart»). En Node el servidor es nuestro.

/** Tiempo máximo para cerrar: 10 s (menos de lo que suelen esperar los gestores antes de matar el proceso). */
export const CIERRE_MAXIMO_MS = 10_000;

/**
 * Prepara la función que cierra todo en orden. Se llama una sola vez, aunque llegue otra señal.
 * @param {object} piezas
 * @param {import("node:http").Server} piezas.servidor  el que devolvió app.listen()
 * @param {() => (Promise<void> | null)} [piezas.detenerLimpieza]  la que devuelve programarLimpiezaDemos
 * @param {() => Promise<void>} piezas.cerrarBase  pool.end()
 * @param {number} [piezas.maximoMs]
 * @param {(codigo: number) => void} [piezas.salir]  process.exit; las pruebas la cambian
 * @param {(texto: string) => void} [piezas.avisar]
 * @returns {(senal: string) => Promise<void>}
 */
export function prepararCierre({
    servidor, detenerLimpieza = () => null, cerrarBase, maximoMs = CIERRE_MAXIMO_MS,
    salir = (codigo) => process.exit(codigo), avisar = (texto) => console.log(texto),
}) {
    let cerrando = null;
    return function cerrar(senal) {
        if (cerrando) return cerrando;
        avisar(`${senal} recibido: cierre ordenado (máximo ${maximoMs / 1000} s).`);

        const limite = setTimeout(() => {
            avisar(`El cierre pasó de ${maximoMs / 1000} s: se cortan las conexiones que quedan.`);
            servidor.closeAllConnections();
            salir(1);
        }, maximoMs);
        limite.unref();

        cerrando = (async () => {
            // close() deja de aceptar conexiones y llama a su función cuando la última se cierra.
            // closeIdleConnections() cierra ya las que están abiertas sin petición (keep-alive).
            const servidorCerrado = new Promise((listo) => servidor.close(() => listo()));
            servidor.closeIdleConnections();
            // Una petición en curso por keep-alive deja su conexión abierta al terminar; sin esto,
            // el cierre esperaría a que venza (5 s). Cada 100 ms se cierran las que ya quedaron libres.
            const barrido = setInterval(() => servidor.closeIdleConnections(), 100);
            barrido.unref();
            // La limpieza se detiene ya (no empieza otra vuelta), en paralelo con las peticiones.
            await Promise.all([servidorCerrado.finally(() => clearInterval(barrido)), detenerLimpieza()]);
            await cerrarBase();
            clearTimeout(limite);
            avisar("Servidor cerrado: sin peticiones en curso y sin conexiones a la base.");
            salir(0);
        })().catch((error) => {
            clearTimeout(limite);
            avisar(`El cierre falló: ${error.message}`);
            salir(1);
        });
        return cerrando;
    };
}
