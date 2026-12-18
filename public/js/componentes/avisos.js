// avisos.js — Mensajes de éxito y de error (toasts, P-07, RF-34).
//
// Es un STORE de Alpine: un estado compartido por toda la página. Cualquier
// componente lo usa con this.$store.avisos.exito("…") sin conocer el HTML de
// los avisos. Es como una "sesión flash" de PHP, pero sin recargar la página.

const DURACION_MS = 4000; // guía §5: desaparecen a los 4 s
let siguienteId = 1;

export const storeAvisos = {
    lista: [], // [{ id, tipo: "exito" | "error", texto }]

    exito(texto) { this.agregar("exito", texto); },
    error(texto) { this.agregar("error", texto); },

    agregar(tipo, texto) {
        const id = siguienteId++;
        this.lista.push({ id, tipo, texto });
        setTimeout(() => this.cerrar(id), DURACION_MS);
    },
    cerrar(id) {
        this.lista = this.lista.filter((aviso) => aviso.id !== id);
    },
};

/** Componente que pinta los avisos: x-data="avisos". */
export function avisos() {
    return {
        get lista() { return this.$store.avisos.lista; },
        esExito(aviso) { return aviso.tipo === "exito"; },
        clase(aviso) { return `aviso-flotante aviso-flotante--${aviso.tipo}`; },
        cerrar(aviso) { this.$store.avisos.cerrar(aviso.id); },
    };
}
