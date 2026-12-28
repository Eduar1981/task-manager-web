// exportar-tiempos.js — Botón y modal «Exportar tiempos» (iteración 11, paso 4: RF-46, RF-47;
// guía §5; mockup P-11; ADR-020). Es una PARTE del componente "tareas" (se une en tareas.js
// con combinar()), como tomar-tiempo.js.
//
// Flujo:
//   1. Se abre con el rango por defecto (del 1 del mes a hoy) y «CSV para Excel».
//   2. Cada cambio de fecha se valida al instante; si el rango es válido, se pide el resumen
//      (GET /pomodoros) un momento después de dejar de escribir: «12 sesiones · 5 h 0 min».
//   3. «Descargar 12 sesiones» pide el archivo con fetch y lo guarda con un enlace temporal
//      (Blob + <a download>). Sin sesiones en el rango, el botón queda deshabilitado.
//   4. Un 401 (sesión vencida) se muestra en el modal con «Iniciar sesión», sin perder lo elegido.
//
// En PHP la descarga sería un header('Content-Disposition: attachment') y un enlace normal; aquí
// se pide con fetch para poder mostrar los errores en la página (ADR-020 §4).

import { descargarTiempos, resumenTiempos } from "../api.js";
import { hoyColombia } from "../utilidades/fechas.js";
import {
    erroresRango, nombreDelArchivo, rangoPorDefecto, textoDescargar, textoSesiones, textoTiempoTotal,
} from "../utilidades/exportar.js";

const ESPERA_RESUMEN_MS = 300; // pausa al escribir antes de pedir el resumen
let temporizadorResumen = null;
let ultimaConsulta = 0; // solo vale la respuesta de la última consulta (si cambian rápido las fechas)

const estadoVacio = () => ({
    desde: "",
    hasta: "",
    formato: "csv",
    resumen: "inicial", // "inicial" | "cargando" | "listo" | "error"
    total: 0,
    segundos: 0,
    erroresServidor: {},
    mensaje: "", // error general (sin conexión, 500…)
    sesionVencida: false,
    descargando: false,
});

export function exportarTiempos() {
    return {
        ex: estadoVacio(),

        // ---------- Abrir y cerrar ----------
        abrirExportar() {
            this.recordarFoco();
            this.ex = { ...estadoVacio(), ...rangoPorDefecto(hoyColombia()) };
            this.$refs.dialogoExportar.showModal(); // el foco va a «Desde» (autofocus)
            this.consultarResumen();
        },
        cerrarExportar() {
            clearTimeout(temporizadorResumen);
            this.cerrarDialogo("dialogoExportar");
        },

        // ---------- Rango ----------
        get erroresExportar() {
            return { ...erroresRango(this.ex.desde, this.ex.hasta), ...this.ex.erroresServidor };
        },
        tieneErrorExportar(campo) { return Boolean(this.erroresExportar[campo]); },
        errorExportar(campo) { return this.erroresExportar[campo] ?? ""; },
        get rangoValido() { return Object.keys(erroresRango(this.ex.desde, this.ex.hasta)).length === 0; },

        alCambiarRango() {
            this.ex.erroresServidor = {};
            this.ex.mensaje = "";
            clearTimeout(temporizadorResumen);
            if (!this.rangoValido) {
                ultimaConsulta += 1; // una respuesta que ya venía en camino no pisa el error
                this.ex.resumen = "inicial";
                return;
            }
            this.ex.resumen = "cargando";
            temporizadorResumen = setTimeout(() => this.consultarResumen(), ESPERA_RESUMEN_MS);
        },

        async consultarResumen() {
            if (!this.rangoValido) return;
            const consulta = ++ultimaConsulta;
            this.ex.resumen = "cargando";
            try {
                const { meta } = await resumenTiempos({ desde: this.ex.desde, hasta: this.ex.hasta });
                if (consulta !== ultimaConsulta) return;
                this.ex.total = meta.total;
                this.ex.segundos = meta.total_segundos;
                this.ex.resumen = "listo";
                this.ex.sesionVencida = false;
            } catch (error) {
                if (consulta !== ultimaConsulta) return;
                this.mostrarErrorExportar(error);
            }
        },

        mostrarErrorExportar(error) {
            this.ex.resumen = "error";
            if (error.status === 401) {
                this.ex.sesionVencida = true;
                this.ex.mensaje = error.message;
            } else if (error.status === 400 && error.errores) {
                this.ex.erroresServidor = error.errores;
            } else {
                this.ex.mensaje = error.message;
            }
        },

        // ---------- Lo que se ve ----------
        get exportarCargando() { return this.ex.resumen === "cargando"; },
        get exportarSinSesiones() { return this.ex.resumen === "listo" && this.ex.total === 0; },
        get exportarConSesiones() { return this.ex.resumen === "listo" && this.ex.total > 0; },
        get claseResumenExportar() {
            const visible = this.exportarCargando || this.ex.resumen === "listo";
            return visible ? "exportar__resumen exportar__resumen--visible" : "exportar__resumen";
        },
        get textoResumenSesiones() { return textoSesiones(this.ex.total); },
        get textoResumenTiempo() { return textoTiempoTotal(this.ex.segundos); },
        get hayMensajeExportar() { return this.ex.mensaje !== ""; },
        get textoBotonDescargar() { return this.ex.descargando ? "Descargando…" : textoDescargar(this.exportarConSesiones ? this.ex.total : 0); },
        // disabled de verdad (no aria-disabled): sin sesiones no hay nada que descargar, como el
        // mockup P-11. El motivo se lee en el resumen, que es role="status".
        get descargaDeshabilitada() { return !this.exportarConSesiones || this.ex.descargando; },
        claseFormato(valor) { return this.ex.formato === valor ? "opcion-formato opcion-formato--elegida" : "opcion-formato"; },

        // ---------- Descargar (RF-46) ----------
        async descargar() {
            if (this.descargaDeshabilitada) return;
            const { formato, desde, hasta } = this.ex;
            const total = this.ex.total;
            this.ex.descargando = true;
            this.ex.mensaje = "";
            try {
                const { archivo, cabecera } = await descargarTiempos({ formato, desde, hasta });
                const nombre = nombreDelArchivo(cabecera, `tiempos-${desde}-a-${hasta}.${formato}`);
                guardarArchivo(archivo, nombre);
                this.ex.descargando = false;
                this.cerrarExportar();
                this.$store.avisos.exito(`Descargaste ${textoSesiones(total)} en ${nombre}.`);
            } catch (error) {
                this.ex.descargando = false;
                this.mostrarErrorExportar(error);
            }
        },
    };
}

/**
 * Guarda el archivo con el nombre dado: un enlace temporal con `download` que apunta al Blob.
 * El enlace no se agrega a la página de forma visible y la URL del Blob se libera después,
 * cuando el navegador ya empezó la descarga.
 */
function guardarArchivo(archivo, nombre) {
    const url = URL.createObjectURL(archivo);
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = nombre;
    enlace.hidden = true;
    document.body.append(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
