// tomar-tiempo.js — Modal «Tomar tiempo» y el botón «Tomar tiempo» de la lista, del menú ⋮
// y de «Más detalles» (iteración 11: RF-48, RF-50, RF-51; guía §5; SDD §2.4, ADR-021).
// Es una PARTE del componente "tareas" (se une en tareas.js con combinar()).
//
// Reglas:
//   - Los límites salen de la respuesta del servidor (GET …/configuracion-pomodoro): son los
//     mismos del validador, así navegador y servidor nunca dicen cosas distintas.
//   - Validación en tiempo real; un error nunca borra lo escrito.
//   - Nada se guarda hasta «Iniciar pomodoro»: el servidor guarda la configuración y crea
//     la sesión en la misma transacción (si el inicio falla, no se guarda nada).
//   - RN-07: se envían minutos y ciclo, nunca horas ni segundos.

import { configuracionPomodoro, iniciarPomodoro } from "../api.js";
import {
    CAMPOS_CONFIG, aTextos, cuerpoInicio, erroresConfig, sonDistintos, textoValores,
} from "../utilidades/pomodoro.js";

const TEXTO_ORIGEN = { tarea: "Valores de esta tarea", usuario: "Tus valores generales", fabrica: "Valores de fábrica" };

const estadoVacio = () => ({
    tarea: null,
    campos: { trabajo_minutos: "", descanso_minutos: "", descanso_largo_minutos: "", pomodoros_por_ciclo: "" },
    cargados: null, // los valores con que se abrió
    referencia: null, // contra qué se comparan los cambios (cargados, o los que puso Restablecer)
    origen: "fabrica",
    generales: null,
    fabrica: null,
    limites: null,
    restablecido: false,
    guardarEn: "tarea", // «Solo esta tarea», marcada por defecto (RF-51)
    tocados: {},
    erroresServidor: {},
    mensaje: "",
    iniciando: false,
});

export function tomarTiempo() {
    return {
        tt: estadoVacio(),
        abriendoTiempo: null, // id de la tarea mientras se pide su configuración
        motivoOcultoDe: null, // Esc oculta el globo del motivo en escritorio

        // ---------- El botón en la lista, el menú ⋮ y el detalle (RF-48) ----------
        muestraBotonTiempo(tarea) { return !tarea.completada; },
        tiempoEnCurso(tarea) { return this.$store.pomodoro.esDeTarea(tarea.id); },
        tiempoBloqueado(tarea) { return this.$store.pomodoro.hayActivo && !this.$store.pomodoro.esDeTarea(tarea.id); },
        textoBotonTiempo(tarea) { return this.tiempoEnCurso(tarea) ? this.$store.pomodoro.reloj : "Tomar tiempo"; },
        textoMenuTiempo(tarea) { return this.tiempoEnCurso(tarea) ? "Ver pomodoro" : "Tomar tiempo"; },
        etiquetaBotonTiempo(tarea) {
            if (this.tiempoEnCurso(tarea)) {
                return `Pomodoro en curso en «${tarea.titulo}»: quedan ${this.$store.pomodoro.relojHablado}. Ir a la barra del pomodoro`;
            }
            return `Tomar tiempo en «${tarea.titulo}»`;
        },
        claseBotonTiempo(tarea) {
            if (this.tiempoEnCurso(tarea)) return "boton boton-tiempo boton-tiempo--en-curso";
            if (this.tiempoBloqueado(tarea)) return "boton boton-tiempo boton-tiempo--bloqueado";
            return "boton boton-tiempo";
        },
        // aria-disabled (no disabled): el botón sigue en el orden de Tab y el lector lee el motivo.
        ariaDisabledTiempo(tarea) { return this.tiempoBloqueado(tarea) ? "true" : null; },
        haspopupTiempo(tarea) { return this.tiempoEnCurso(tarea) ? null : "dialog"; },
        idMotivoTiempo(tarea) { return `motivo-tiempo-${tarea.id}`; },
        describedbyTiempo(tarea) { return this.tiempoBloqueado(tarea) ? this.idMotivoTiempo(tarea) : null; },
        get describedbyDetalleTiempo() {
            return this.tareaSeleccionada && this.tiempoBloqueado(this.tareaSeleccionada) ? "motivo-tiempo-detalle" : null;
        },
        get textoMotivoLargo() { return `Ya tienes un pomodoro en curso en «${this.$store.pomodoro.tituloTarea}».`; },
        claseMotivoTiempo(tarea) {
            return this.motivoOcultoDe === tarea.id ? "motivo-tiempo motivo-tiempo--oculto" : "motivo-tiempo";
        },
        ocultarMotivo(tarea) { this.motivoOcultoDe = tarea.id; },
        mostrarMotivo() { this.motivoOcultoDe = null; },
        estaAbriendoTiempo(tarea) { return this.abriendoTiempo === tarea.id; },

        /** Un clic, Enter o Espacio en «Tomar tiempo» (lista, menú ⋮ o detalle). */
        pulsarTiempo(tarea) {
            if (this.tiempoEnCurso(tarea)) return this.irABarra();
            if (this.tiempoBloqueado(tarea)) return; // el motivo ya se ve (foco o globo)
            this.abrirTomarTiempo(tarea);
        },
        pulsarTiempoSeleccionada() { this.pulsarTiempo(this.tareaSeleccionada); },

        // ---------- Abrir el modal (RF-50) ----------
        async abrirTomarTiempo(tarea) {
            if (this.abriendoTiempo) return; // evita doble clic
            this.recordarFoco(); // antes de esperar: el foco todavía está en el botón que lo abrió
            this.cerrarMenu();
            this.abriendoTiempo = tarea.id;
            let datos;
            try {
                ({ datos } = await configuracionPomodoro(tarea.id));
            } catch (error) {
                this.abriendoTiempo = null;
                this.$store.avisos.error(error.status === 404 ? "Esa tarea ya no existe." : error.message);
                if (error.status === 404) this.cargar();
                this.devolverFoco();
                return;
            }
            this.abriendoTiempo = null;
            this.tt = {
                ...estadoVacio(),
                tarea,
                campos: aTextos(datos.valores),
                cargados: datos.valores,
                referencia: datos.valores,
                origen: datos.origen,
                generales: datos.generales,
                fabrica: datos.fabrica,
                limites: datos.limites,
            };
            // Cerrar el detalle y abrir este modal en el mismo paso: así el "close" del detalle
            // ve otro modal abierto y no mueve el foco (devolverFoco).
            this.cerrarDialogo("dialogoDetalle");
            this.$refs.dialogoTiempo.showModal(); // el foco va a «Iniciar pomodoro» (autofocus)
        },
        cerrarTomarTiempo() { this.cerrarDialogo("dialogoTiempo"); },

        // ---------- Mientras se escribe ----------
        alEscribirTiempo(campo) {
            this.tt.tocados[campo] = true;
            delete this.tt.erroresServidor[campo];
            this.tt.erroresServidor = { ...this.tt.erroresServidor };
            this.tt.mensaje = "";
        },
        alSalirTiempo(campo) { this.tt.tocados[campo] = true; },
        get erroresTiempo() { return this.tt.limites ? erroresConfig(this.tt.campos, this.tt.limites) : {}; },
        errorTiempo(campo) {
            if (this.tt.erroresServidor[campo]) return this.tt.erroresServidor[campo];
            return this.tt.tocados[campo] ? (this.erroresTiempo[campo] ?? "") : "";
        },
        tieneErrorTiempo(campo) { return this.errorTiempo(campo) !== ""; },
        get hayCambiosTiempo() { return this.tt.referencia !== null && sonDistintos(this.tt.campos, this.tt.referencia); },
        /** Para modales.js: con cambios, el clic por fuera no cierra (no se pierde lo escrito). */
        get conCambiosTiempo() { return this.hayCambiosTiempo || this.tt.restablecido ? "true" : "false"; },
        get muestraGuardarEn() { return this.hayCambiosTiempo; },
        get tituloTareaTiempo() { return this.tt.tarea ? `En «${this.tt.tarea.titulo}»` : ""; },
        get textoOrigenTiempo() {
            let origen = TEXTO_ORIGEN[this.tt.origen] ?? "";
            if (this.tt.restablecido) origen = this.tt.generales ? TEXTO_ORIGEN.usuario : TEXTO_ORIGEN.fabrica;
            return this.hayCambiosTiempo ? `${origen}. Cambiaste algunos.` : origen;
        },
        limiteTexto(campo) {
            const l = this.tt.limites?.[campo];
            if (!l) return "";
            return campo === "pomodoros_por_ciclo" ? `De ${l.min} a ${l.max} pomodoros.` : `De ${l.min} a ${l.max} minutos.`;
        },
        limiteMin(campo) { return this.tt.limites?.[campo]?.min ?? null; },
        limiteMax(campo) { return this.tt.limites?.[campo]?.max ?? null; },

        // ---------- Restablecer valores (RF-51, ADR-021 §7) ----------
        get tieneValoresPropios() { return this.tt.origen === "tarea"; },
        get valoresRestablecer() {
            return this.tieneValoresPropios ? (this.tt.generales ?? this.tt.fabrica) : this.tt.fabrica;
        },
        get textoRestablecer() {
            const valores = this.valoresRestablecer;
            if (!valores) return "";
            return this.tieneValoresPropios && this.tt.generales
                ? `Vuelve a tus valores generales: ${textoValores(valores)}.`
                : `Vuelve a los de fábrica: ${textoValores(valores)}.`;
        },
        get restablecerDeshabilitado() {
            if (!this.tt.fabrica) return true;
            if (this.tieneValoresPropios) return this.tt.restablecido && !this.hayCambiosTiempo;
            return !sonDistintos(this.tt.campos, this.tt.fabrica);
        },
        get ariaDisabledRestablecer() { return this.restablecerDeshabilitado ? "true" : null; },
        get muestraNotaRestablecido() { return this.tt.restablecido && !this.hayCambiosTiempo; },
        get textoNotaRestablecido() {
            return this.tt.generales
                ? "Al iniciar, esta tarea volverá a usar tus valores generales."
                : "Al iniciar, esta tarea volverá a usar los valores de fábrica.";
        },
        restablecerValores() {
            if (this.restablecerDeshabilitado) return;
            const valores = this.valoresRestablecer;
            this.tt.campos = aTextos(valores);
            this.tt.tocados = {};
            this.tt.erroresServidor = {};
            this.tt.mensaje = "";
            if (this.tieneValoresPropios) {
                // La tarea dejará de tener valores propios: se compara contra lo restablecido.
                this.tt.restablecido = true;
                this.tt.referencia = valores;
            }
            // Si no tenía valores propios, poner los de fábrica es un cambio normal.
        },

        // ---------- Iniciar (RF-40, RF-51) ----------
        get iniciarTiempoDeshabilitado() { return this.tt.iniciando || Object.keys(this.erroresTiempo).length > 0; },
        get ariaDisabledIniciar() { return this.iniciarTiempoDeshabilitado ? "true" : null; },
        get textoIniciarTiempo() { return this.tt.iniciando ? "Iniciando…" : "Iniciar pomodoro"; },
        async iniciarTiempo() {
            if (this.tt.iniciando) return;
            const errores = this.erroresTiempo;
            if (Object.keys(errores).length > 0) {
                // Como en los demás formularios: se muestran todos y el foco va al primero.
                CAMPOS_CONFIG.forEach((campo) => { this.tt.tocados[campo] = true; });
                this.enfocarCampoTiempo(CAMPOS_CONFIG.find((campo) => errores[campo]));
                return;
            }
            const tarea = this.tt.tarea;
            const cuerpo = cuerpoInicio({
                campos: this.tt.campos,
                referencia: this.tt.referencia,
                restablecido: this.tt.restablecido,
                guardarEn: this.tt.guardarEn,
            });
            this.tt.iniciando = true;
            this.tt.mensaje = "";
            const antes = Date.now();
            try {
                const { datos } = await iniciarPomodoro(tarea.id, cuerpo);
                this.$store.pomodoro.alIniciar(datos, antes, Date.now());
                this.cerrarTomarTiempo(); // el foco vuelve al botón, que ahora muestra el tiempo
            } catch (error) {
                this.alFallarInicio(error);
            } finally {
                this.tt.iniciando = false;
            }
        },
        alFallarInicio(error) {
            if (error.status === 400 && error.errores) {
                // "configuracion.trabajo_minutos" → junto a su campo; lo escrito se conserva.
                const porCampo = {};
                for (const [clave, mensaje] of Object.entries(error.errores)) {
                    const campo = clave.replace(/^configuracion\./, "");
                    if (CAMPOS_CONFIG.includes(campo)) porCampo[campo] = mensaje;
                }
                this.tt.erroresServidor = porCampo;
                this.tt.mensaje = Object.keys(porCampo).length > 0 ? "" : error.message;
                this.enfocarCampoTiempo(CAMPOS_CONFIG.find((campo) => porCampo[campo]));
                return;
            }
            if (error.status === 409 || error.status === 404) {
                // 409: otra pestaña ya inició uno, o la tarea se completó. 404: ya no existe.
                // No se guardó ningún valor (transacción). Se cierra y la lista se pone al día.
                this.cerrarTomarTiempo();
                this.$store.avisos.error(error.status === 404 ? "Esa tarea ya no existe." : error.message);
                this.$store.pomodoro.recuperar();
                this.cargar();
                return;
            }
            this.tt.mensaje = error.message; // sin conexión u otro: el modal sigue abierto con lo escrito
        },
        get hayMensajeTiempo() { return this.tt.mensaje !== ""; },
        enfocarCampoTiempo(campo) {
            if (campo) this.$nextTick(() => document.getElementById(`tiempo-${campo}`)?.focus());
        },
    };
}
