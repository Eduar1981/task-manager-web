// conexion.js — Aviso "Sin conexión" dentro de la app (P-08).
// El navegador avisa con los eventos "offline" y "online" cuando se cae o vuelve
// el internet. Una página aparte no serviría: sin internet no se puede descargar.
//
// Al volver la conexión, la lista se recarga sola (tareas.js escucha "online").

export function conexion() {
    return {
        enLinea: navigator.onLine,

        init() {
            window.addEventListener("offline", () => { this.enLinea = false; });
            window.addEventListener("online", () => { this.enLinea = true; });
        },

        get sinConexion() { return !this.enLinea; },
    };
}
