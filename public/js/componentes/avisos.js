// avisos.js — Mensajes de éxito y de error (toasts, P-07, RF-34).
//
// Es un STORE de Alpine: un estado compartido por toda la página. Cualquier
// componente lo usa con this.$store.avisos.exito("…") sin conocer el HTML de
// los avisos. Es como una "sesión flash" de PHP, pero sin recargar la página.

const DURACION_MS = 4000; // guía §5: desaparecen a los 4 s
const MAXIMO = 3; // guía 1.16: más avisos taparían la página; sale el más viejo
let siguienteId = 1;

export const storeAvisos = {
    lista: [], // [{ id, tipo: "exito" | "error" | "info", texto }]

    exito(texto) { this.agregar("exito", texto); },
    error(texto) { this.agregar("error", texto); },
    info(texto) { this.agregar("info", texto); }, // iteración 11: «terminó mientras no estabas» (RF-43)

    agregar(tipo, texto) {
        const id = siguienteId++;
        this.lista.push({ id, tipo, texto });
        if (this.lista.length > MAXIMO) this.lista = this.lista.slice(-MAXIMO);
        setTimeout(() => this.cerrar(id), DURACION_MS);
    },
    cerrar(id) {
        this.lista = this.lista.filter((aviso) => aviso.id !== id);
    },
};

/** Componente que pinta los avisos: x-data="avisos". */
export function avisos() {
    return {
        /**
         * Los avisos salen justo debajo de la cabecera (guía 1.16). Su alto cambia con el ancho,
         * el zoom o el nombre del usuario, así que se mide con ResizeObserver y se escribe en
         * --alto-cabecera, igual que el pomodoro escribe --alto-pie.
         */
        init() {
            const cabecera = document.querySelector(".cabecera");
            if (!cabecera) return;
            const medir = () => document.documentElement.style.setProperty(
                "--alto-cabecera", `${Math.ceil(cabecera.getBoundingClientRect().height)}px`);
            medir();
            if ("ResizeObserver" in window) new ResizeObserver(medir).observe(cabecera);
        },
        get lista() { return this.$store.avisos.lista; },
        esExito(aviso) { return aviso.tipo === "exito"; },
        esError(aviso) { return aviso.tipo === "error"; },
        esInfo(aviso) { return aviso.tipo === "info"; },
        clase(aviso) { return `aviso-flotante aviso-flotante--${aviso.tipo}`; },
        cerrar(aviso) { this.$store.avisos.cerrar(aviso.id); },
    };
}
