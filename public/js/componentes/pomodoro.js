// pomodoro.js — Store del pomodoro, barra, confirmación de «Terminar» y aviso al completar
// (iteración 11, parte A del paso 3: RF-42 a RF-45, RF-48, RF-49; SDD §2.4).
//
// STORE: Alpine.store("pomodoro") guarda el pomodoro en curso para TODA la página. La lista
// lo lee para cambiar «Tomar tiempo» por el tiempo restante o deshabilitarlo; la barra, para
// la cuenta regresiva. En PHP sería como un dato en $_SESSION que todas las vistas leen,
// pero reactivo: si cambia, Alpine vuelve a pintar lo que lo usa, sin recargar.
//
// El reloj que manda es el del SERVIDOR (RN-07, ADR-019). El navegador solo muestra:
//   restante = fin_planeado − (Date.now() + desfase)      (utilidades/pomodoro.js)
// cada 250 ms. Nunca resta segundos, así que una pestaña dormida vuelve con la hora exacta.
//
// Al llegar a cero NO se llama a «terminar»: se pide GET /pomodoros/activo, que cierra el
// pomodoro como completado SOLO si de verdad venció según el reloj del servidor (RN-09).
// Si este equipo iba medio segundo adelantado, «terminar» lo habría guardado como
// interrumpido con 1499 s; «activo» en cambio devuelve lo que falta y la cuenta se corrige.
// (SDD 1.22 §2.4.)

import Alpine from "../../vendor/alpine-csp.esm.min.js";
import { pomodoroActivo, terminarPomodoro } from "../api.js";
import {
    calcularDesfase, restanteMs, textoCompletado, textoDuracion, textoReloj, textoRelojHablado,
} from "../utilidades/pomodoro.js";

const CADA_MS = 250; // frecuencia con que se recalcula (no se cuenta: se recalcula)
const MARGEN_MS = 1000; // al llegar a 0 se espera 1 s antes de preguntar, por si el desfase falla
const CINCO_MIN_MS = 5 * 60 * 1000;
const CANAL = "tareas-pomodoro"; // BroadcastChannel entre pestañas (SDD §2.4)

const avisos = () => Alpine.store("avisos");

export const storePomodoro = {
    activo: null, // la sesión en curso, con la forma de la API (o null)
    finMs: 0,
    desfaseMs: 0,
    restante: 0, // ms que faltan, recalculados cada 250 ms
    aviso: null, // { id, titulo, texto } del aviso «Pomodoro completado» (RF-49)
    anuncio: "", // lo que oye el lector de pantalla: inicio y «quedan 5 minutos»
    revisando: false,
    terminando: false,
    avisoCinco: false,
    intervalo: null,
    canal: null,

    // Alpine llama a init() del store al registrarlo (main.js).
    init() {
        this.recuperar();
        // RF-42, RF-45: al volver a la pestaña o recuperar la red, se pregunta al servidor.
        document.addEventListener("visibilitychange", () => {
            if (document.visibilityState === "visible") this.recuperar();
        });
        window.addEventListener("online", () => this.recuperar());
        if ("BroadcastChannel" in window) {
            this.canal = new BroadcastChannel(CANAL);
            this.canal.addEventListener("message", (evento) => this.alMensaje(evento.data));
        }
    },

    // ---------- Leer ----------
    get hayActivo() { return this.activo !== null; },
    esDeTarea(tareaId) { return this.activo !== null && this.activo.tarea.id === tareaId; },
    get reloj() { return textoReloj(this.restante); },
    get relojHablado() { return textoRelojHablado(this.restante); },
    get tituloTarea() { return this.activo ? this.activo.tarea.titulo : ""; },

    // ---------- Recuperar desde el servidor (RF-42, RF-43, RF-45) ----------
    /**
     * @param {{ alLlegarACero?: boolean }} opciones  true cuando la cuenta de ESTA pestaña llegó a 0
     */
    async recuperar({ alLlegarACero = false } = {}) {
        const conocido = this.activo; // el que mostraba esta pestaña
        let respuesta;
        const antes = Date.now();
        try {
            respuesta = await pomodoroActivo();
        } catch {
            return; // sin red: la cuenta sigue con lo que ya sabía; se reintenta al volver ("online")
        }
        const despues = Date.now();

        const cerrado = respuesta.meta?.cerrado ?? null;
        if (cerrado) {
            if (conocido && conocido.id === cerrado.id) {
                this.mostrarCompletado(cerrado); // lo veía esta pestaña: aviso de siempre (RF-49)
                this.avisarOtras({ tipo: "completado", sesion: cerrado });
            } else {
                // RF-43: venció con la página cerrada o la sesión vencida.
                avisos().info(`Tu pomodoro en «${cerrado.tarea.titulo}» terminó mientras no estabas. Se guardaron ${textoDuracion(cerrado.duracion_segundos)}.`);
            }
        } else if (alLlegarACero && conocido && respuesta.datos?.id !== conocido.id && this.aviso?.id !== conocido.id) {
            // Ya no está y no lo cerró esta consulta: lo cerró otra pestaña u otro equipo.
            // El aviso sale igual (RF-49), con los datos que tenía esta pestaña.
            this.mostrarCompletado({ ...conocido, duracion_segundos: conocido.duracion_planeada_segundos }, { sinCiclo: true });
        }

        if (respuesta.datos) this.establecer(respuesta.datos, antes, despues);
        else this.limpiar();
    },

    /** Guarda la sesión en curso y arranca la cuenta. */
    establecer(sesion, antesMs, despuesMs) {
        const nueva = !this.activo || this.activo.id !== sesion.id;
        this.activo = sesion;
        this.finMs = Date.parse(sesion.fin_planeado);
        this.desfaseMs = calcularDesfase(sesion.ahora, antesMs, despuesMs);
        if (nueva) this.avisoCinco = false;
        this.tic();
        if (!this.intervalo) this.intervalo = setInterval(() => this.tic(), CADA_MS);
    },

    limpiar() {
        this.activo = null;
        this.restante = 0;
        clearInterval(this.intervalo);
        this.intervalo = null;
    },

    tic() {
        if (!this.activo) return;
        const falta = restanteMs(this.finMs, this.desfaseMs, Date.now());
        this.restante = Math.max(0, falta);
        // «Quedan 5 minutos» se anuncia una vez, si el pomodoro dura más que eso.
        if (!this.avisoCinco && falta <= CINCO_MIN_MS && this.activo.duracion_planeada_segundos * 1000 > CINCO_MIN_MS) {
            this.avisoCinco = true;
            if (falta > CINCO_MIN_MS - 5000) this.anunciar("Quedan 5 minutos de pomodoro.");
        }
        if (falta <= -MARGEN_MS && !this.revisando) this.alLlegarACero();
    },

    async alLlegarACero() {
        this.revisando = true;
        try {
            await this.recuperar({ alLlegarACero: true });
        } finally {
            // Si el servidor dijo que aún faltaba (reloj adelantado), la cuenta ya se corrigió.
            // Para no preguntar cuatro veces por segundo si falla la red, se espera un poco.
            setTimeout(() => { this.revisando = false; }, 3000);
        }
    },

    // ---------- Acciones ----------
    /** Lo llama el modal «Tomar tiempo» con la respuesta 201 (RF-40). */
    alIniciar(sesion, antesMs, despuesMs) {
        this.establecer(sesion, antesMs, despuesMs);
        this.anunciar(`Pomodoro iniciado en «${sesion.tarea.titulo}». Quedan ${textoRelojHablado(this.restante)}.`);
        this.avisarOtras({ tipo: "cambio" });
    },

    /** «Sí, terminar» de la confirmación (RF-44). */
    async terminar() {
        if (!this.activo || this.terminando) return;
        const sesion = this.activo;
        this.terminando = true;
        try {
            const { datos } = await terminarPomodoro(sesion.id);
            this.limpiar();
            if (datos.resultado === "completado") this.mostrarCompletado(datos); // justo llegó a cero
            else avisos().exito(`Pomodoro terminado. Se guardaron ${textoDuracion(datos.duracion_segundos)} en «${datos.tarea.titulo}».`);
            this.avisarOtras({ tipo: "cambio" });
        } catch (error) {
            // 409 «ya terminó» (lo cerró otra pestaña) o 404: se pregunta cómo quedó.
            if (error.status === 409 || error.status === 404) await this.recuperar({ alLlegarACero: true });
            else avisos().error(error.message);
        } finally {
            this.terminando = false;
        }
    },

    /** RN-11: al eliminar o completar la tarea, la API ya terminó su pomodoro. */
    alTerminarPorTarea() {
        this.limpiar();
        this.avisarOtras({ tipo: "cambio" });
    },

    mostrarCompletado(sesion, { sinCiclo = false } = {}) {
        const datos = sinCiclo ? { ...sesion, completados_en_ciclo: undefined } : sesion;
        this.aviso = { id: sesion.id, titulo: "Pomodoro completado", texto: textoCompletado(datos) };
    },
    cerrarAviso() { this.aviso = null; },

    anunciar(texto) {
        // Vaciar y volver a escribir: así el lector repite un texto igual al anterior.
        this.anuncio = "";
        setTimeout(() => { this.anuncio = texto; }, 50);
    },

    // ---------- Varias pestañas (SDD §2.4) ----------
    avisarOtras(mensaje) { this.canal?.postMessage(mensaje); },
    alMensaje(mensaje) {
        if (mensaje?.tipo === "completado" && this.activo && this.activo.id === mensaje.sesion.id) {
            this.limpiar();
            this.mostrarCompletado(mensaje.sesion);
            return;
        }
        // El aviso «sin ciclo» de esta pestaña se completa con los datos de la que lo cerró.
        if (mensaje?.tipo === "completado" && this.aviso?.id === mensaje.sesion.id) {
            this.mostrarCompletado(mensaje.sesion);
            return;
        }
        this.recuperar();
    },
};

/**
 * PARTE del componente "tareas" (se une en tareas.js con combinar()): la barra fija abajo,
 * la confirmación de «Terminar» y el aviso al completar. Va en el mismo componente que la
 * lista porque comparte el pie fijo con «Nueva tarea» y el manejo del foco.
 */
export function barraPomodoro() {
    return {
        textoConfirmarTerminar: "",

        /**
         * Pie fijo (RF-48, SDD §2.4): la barra y «Nueva tarea» van en un solo contenedor fijo.
         * Un ResizeObserver mide su alto real (cambia si aparece la barra, si el texto se parte
         * o con el zoom) y lo escribe en --alto-pie: la lista reserva ese espacio al final y la
         * página lo usa en scroll-padding-bottom, para que nada con foco quede tapado.
         */
        iniciarPie() {
            const pie = this.$refs.pieFijo;
            if (!pie || !("ResizeObserver" in window)) return;
            new ResizeObserver(() => {
                document.documentElement.style.setProperty("--alto-pie", `${Math.ceil(pie.getBoundingClientRect().height)}px`);
            }).observe(pie);
        },

        get pomodoro() { return this.$store.pomodoro; },
        get hayPomodoro() { return this.$store.pomodoro.hayActivo; },
        get textoEstadoBarra() {
            const a = this.$store.pomodoro.activo;
            return a ? `Trabajando · Pomodoro ${a.numero_en_ciclo} de ${a.pomodoros_por_ciclo}` : "";
        },
        get relojBarra() { return this.$store.pomodoro.reloj; },
        get tareaBarra() { return this.$store.pomodoro.tituloTarea; },
        get anuncioPomodoro() { return this.$store.pomodoro.anuncio; },
        get minutosPlaneados() {
            const a = this.$store.pomodoro.activo;
            return a ? Math.round(a.duracion_planeada_segundos / 60) : 0;
        },
        get minutosHechos() {
            const a = this.$store.pomodoro.activo;
            if (!a) return 0;
            return Math.floor((a.duracion_planeada_segundos * 1000 - this.$store.pomodoro.restante) / 60000);
        },
        get textoAvance() { return `Quedan ${this.$store.pomodoro.relojHablado}`; },
        /** x-effect: la barra de avance crece con una variable CSS (la CSP no deja style="" en el HTML). */
        pintarAvance() {
            const a = this.$store.pomodoro.activo;
            const total = a ? a.duracion_planeada_segundos * 1000 : 1;
            const avance = a ? Math.min(1, Math.max(0, 1 - this.$store.pomodoro.restante / total)) : 0;
            this.$refs.avancePomodoro?.style.setProperty("--avance", avance.toFixed(4));
        },
        /** El tiempo restante de la lista lleva a la barra (guía §5). */
        irABarra() {
            this.cerrarMenu();
            this.cerrarDialogo("dialogoDetalle");
            this.$nextTick(() => this.$refs.barraPomodoro?.focus());
        },

        // ---------- Confirmar «Terminar» (guía §5) ----------
        pedirTerminar() {
            const a = this.$store.pomodoro.activo;
            if (!a) return;
            const hechos = Math.max(0, Math.floor((a.duracion_planeada_segundos * 1000 - this.$store.pomodoro.restante) / 1000));
            this.textoConfirmarTerminar = `Se guardarán ${textoDuracion(hechos)} en «${a.tarea.titulo}» como interrumpido.`;
            this.recordarFoco();
            this.$refs.dialogoTerminar.showModal(); // foco en «Seguir trabajando» (autofocus)
        },
        seguirTrabajando() { this.cerrarDialogo("dialogoTerminar"); },
        async confirmarTerminar() {
            await this.$store.pomodoro.terminar();
            this.focoAlCerrar = null; // la barra desaparece: el foco va a «Nueva tarea»
            this.cerrarDialogo("dialogoTerminar");
        },
        get terminandoPomodoro() { return this.$store.pomodoro.terminando; },
        get textoSiTerminar() { return this.$store.pomodoro.terminando ? "Terminando…" : "Sí, terminar"; },

        // ---------- Aviso al completar (RF-49) ----------
        /**
         * x-effect: abre o cierra el aviso cuando cambia el store. Si el pomodoro llega a 0
         * con la confirmación de «Terminar» abierta, la confirmación se cierra (ya no aplica).
         */
        sincronizarPomodoro() {
            const aviso = this.$store.pomodoro.aviso;
            const hay = this.$store.pomodoro.hayActivo;
            const dialogoAviso = this.$refs.dialogoAvisoPomodoro;
            if (!hay) this.cerrarDialogo("dialogoTerminar");
            if (aviso && dialogoAviso && !dialogoAviso.open) {
                this.recordarFoco();
                dialogoAviso.showModal(); // el foco va a su botón principal (autofocus)
            }
            if (!aviso && dialogoAviso?.open) dialogoAviso.close();
        },
        get hayAvisoPomodoro() { return this.$store.pomodoro.aviso !== null; },
        get tituloAvisoPomodoro() { return this.$store.pomodoro.aviso?.titulo ?? ""; },
        get textoAvisoPomodoro() { return this.$store.pomodoro.aviso?.texto ?? ""; },
        cerrarAvisoPomodoro() { this.cerrarDialogo("dialogoAvisoPomodoro"); },
        /** @close del aviso: con ✕, el botón, Esc o un clic por fuera, el store se limpia. */
        alCerrarAvisoPomodoro() {
            this.$store.pomodoro.cerrarAviso();
            this.devolverFoco();
        },
    };
}
