// pomodoro.js — Store del pomodoro, barra, confirmación de «Terminar», aviso al terminar,
// descansos, alarma y título de la pestaña (iteración 11, paso 3: RF-42 a RF-45, RF-48, RF-49,
// RN-10; SDD §2.4). Parte A: pomodoro y aviso. Parte B: descansos, sonido, avisos del sistema
// y cuenta regresiva en el título.
//
// STORE: Alpine.store("pomodoro") guarda el pomodoro en curso para TODA la página. La lista
// lo lee para cambiar «Tomar tiempo» por el tiempo restante o deshabilitarlo; la barra, para
// la cuenta regresiva. En PHP sería como un dato en $_SESSION que todas las vistas leen,
// pero reactivo: si cambia, Alpine vuelve a pintar lo que lo usa, sin recargar.
//
// El reloj que manda es el del SERVIDOR (RN-07, ADR-019). El navegador solo muestra:
//   restante = fin_planeado − (Date.now() + desfase)      (utilidades/pomodoro.js)
// Nunca resta segundos, así que una pestaña dormida vuelve con la hora exacta.
//
// QUIÉN DESPIERTA A LA PÁGINA (parte B): un Web Worker (utilidades/reloj-fondo.js) manda un
// «tic» cada 250 ms (cada 1 s con la pestaña oculta). Chrome frena los setInterval de una
// pestaña oculta hasta UNO POR MINUTO después de 5 minutos, pero no los del worker: así la
// alarma suena a tiempo en segundo plano. Si el worker no se puede crear, se usa setInterval.
//
// Al llegar a cero NO se llama a «terminar»: se pide GET /pomodoros/activo, que cierra el
// pomodoro como completado SOLO si de verdad venció según el reloj del servidor (RN-09).
// Si este equipo iba medio segundo adelantado, «terminar» lo habría guardado como
// interrumpido con 1499 s; «activo» en cambio devuelve lo que falta y la cuenta se corrige.
// (SDD 1.22 §2.4.)
//
// DESCANSO (RN-10): no va al servidor. Corre en el navegador con su hora de fin guardada en
// localStorage («tareas:descanso:<uuid del usuario>»), y se recupera al recargar.

import Alpine from "../../vendor/alpine-csp.esm.min.js";
import { iniciarPomodoro, mantenerSesion, pomodoroActivo, terminarPomodoro, ultimaActividad } from "../api.js";
import { crearRenovador } from "../utilidades/sesion-viva.js";

// ADR-024: mientras corre un pomodoro o un descanso, la sesión no debe vencer por falta de uso.
const renovador = crearRenovador({ renovar: mantenerSesion, ultimaActividad });
import {
    calcularDesfase, leerDescanso, leerPreferenciasSonido, restanteMs, textoBotonDescanso,
    textoCompletado, textoDescansoTerminado, textoDuracion, textoEstadoDescanso, textoReloj,
    textoRelojHablado, textoTitulo,
} from "../utilidades/pomodoro.js";
import {
    activarSonido, callar, cambiarVolumenSonando, cerrarAvisoSistema, conTurno, estadoSonido,
    iniciarSonido, mostrarAvisoSistema, pedirPermisoAvisos, permisoAvisos, sonar,
} from "../utilidades/alertas.js";

const CADA_MS = 250; // con la pestaña visible (no se cuenta: se recalcula)
const CADA_OCULTA_MS = 1000; // oculta: basta un tic por segundo para el título y la alarma
const MARGEN_MS = 1000; // al llegar a 0 se espera 1 s antes de preguntar, por si el desfase falla
const CINCO_MIN_MS = 5 * 60 * 1000;
const DOCE_HORAS_MS = 12 * 60 * 60 * 1000;
const CANAL = "tareas-pomodoro"; // BroadcastChannel entre pestañas (SDD §2.4)
const CLAVE_SONIDO = "tareas:sonido"; // volumen y «Silenciar», de este navegador
export const PREFIJO_DESCANSO = "tareas:descanso:";

const avisos = () => Alpine.store("avisos");

// Fuera del store: Alpine no necesita vigilar el worker ni el intervalo.
let worker = null;
let intervalo = null;
let cadaActual = 0;

function leerLocal(clave) {
    try { return localStorage.getItem(clave); } catch { return null; }
}
function escribirLocal(clave, valor) {
    try {
        if (valor === null) localStorage.removeItem(clave);
        else localStorage.setItem(clave, valor);
    } catch { /* modo privado sin espacio: el descanso solo vive en esta pestaña */ }
}

export const storePomodoro = {
    activo: null, // la sesión en curso, con la forma de la API (o null)
    finMs: 0,
    desfaseMs: 0,
    restante: 0, // ms que faltan del pomodoro o del descanso, recalculados en cada tic
    descanso: null, // { id, fin, minutos, largo, tarea } mientras corre un descanso (RN-10)
    aviso: null, // { id, tipo: "trabajo"|"descanso", titulo, texto, descanso, tarea } (RF-49)
    anuncio: "", // lo que oye el lector de pantalla: inicio y «quedan 5 minutos»
    revisandoHasta: 0, // mientras se pregunta al servidor por el cero, no se vuelve a preguntar
    terminando: false,
    iniciandoOtro: false,
    avisoCinco: false,
    canal: null,
    sonido: { volumen: 70, silenciado: false }, // preferencias de este navegador
    estadoSonido: "bloqueado", // «listo», «bloqueado» o «sin-soporte»
    permisoAvisos: "default", // «default», «granted», «denied» o «sin-soporte»
    tituloBase: "",
    anunciarSonido: false, // «Activar sonido» de la barra: se anuncia cuando de verdad quede listo

    // Alpine llama a init() del store al registrarlo (main.js).
    init() {
        this.tituloBase = document.title;
        this.sonido = leerPreferenciasSonido(leerLocal(CLAVE_SONIDO));
        iniciarSonido((estado) => {
            const antes = this.estadoSonido;
            this.estadoSonido = estado;
            if (this.anunciarSonido && antes !== "listo" && estado === "listo") {
                this.anunciarSonido = false;
                this.anunciar("Sonido activado.");
            }
        });
        this.permisoAvisos = permisoAvisos();
        this.vigilarPermiso();
        this.iniciarReloj();
        this.recuperar();
        // RF-42, RF-45: al volver a la pestaña o recuperar la red, se pregunta al servidor.
        document.addEventListener("visibilitychange", () => {
            this.ajustarLatido();
            if (document.visibilityState === "visible") {
                this.permisoAvisos = permisoAvisos(); // pudo cambiarlo en la configuración del sitio
                this.recuperar();
            }
        });
        window.addEventListener("online", () => this.recuperar());
        // Volumen y «Silenciar» cambiados en otra pestaña.
        window.addEventListener("storage", (evento) => {
            if (evento.key === CLAVE_SONIDO) this.sonido = leerPreferenciasSonido(evento.newValue);
        });
        if ("BroadcastChannel" in window) {
            this.canal = new BroadcastChannel(CANAL);
            this.canal.addEventListener("message", (evento) => this.alMensaje(evento.data));
        }
        // El descanso se guarda por usuario: se recupera cuando se sabe quién es (sesion.js).
        Alpine.effect(() => {
            const usuario = Alpine.store("sesion").id;
            if (usuario) this.recuperarDescanso(usuario);
        });
        // Título de la pestaña (RF-48): «18:42 · Enfoque», «Descanso 4:59 · Enfoque»…
        Alpine.effect(() => {
            const titulo = textoTitulo({
                aviso: this.aviso, activo: this.activo, descanso: this.descanso,
                restante: this.restante, base: this.tituloBase,
            });
            if (document.title !== titulo) document.title = titulo;
        });
    },

    // ---------- Leer ----------
    get hayActivo() { return this.activo !== null; },
    get hayDescanso() { return this.descanso !== null; },
    esDeTarea(tareaId) { return this.activo !== null && this.activo.tarea.id === tareaId; },
    get reloj() { return textoReloj(this.restante); },
    get relojHablado() { return textoRelojHablado(this.restante); },
    get tituloTarea() {
        if (this.activo) return this.activo.tarea.titulo;
        return this.descanso ? this.descanso.tarea.titulo : "";
    },
    /** La barra avisa del sonido bloqueado solo si hay algo que deba sonar. */
    get sonidoBloqueado() {
        return this.estadoSonido === "bloqueado" && !this.sonido.silenciado && this.sonido.volumen > 0;
    },

    // ---------- Reloj: quién despierta a la página ----------
    iniciarReloj() {
        try {
            worker = new Worker("/js/utilidades/reloj-fondo.js");
            worker.addEventListener("message", () => this.tic());
            worker.addEventListener("error", () => { worker = null; cadaActual = 0; this.ajustarLatido(); });
        } catch {
            worker = null; // sin workers: setInterval (se frena en segundo plano, pero funciona)
        }
    },
    /** Late solo si hay algo corriendo; más despacio con la pestaña oculta. */
    ajustarLatido() {
        const hayAlgo = this.activo !== null || this.descanso !== null;
        const cada = hayAlgo ? (document.hidden ? CADA_OCULTA_MS : CADA_MS) : 0;
        if (cada === cadaActual) return;
        cadaActual = cada;
        if (worker) {
            worker.postMessage(cada ? { tipo: "latir", cada } : { tipo: "parar" });
        } else {
            clearInterval(intervalo);
            intervalo = cada ? setInterval(() => this.tic(), cada) : null;
        }
    },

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
                // Lo veía esta pestaña: aviso de siempre (RF-49). Suena solo si llegó a cero
                // mientras contaba; no si se cerró por otra razón.
                this.mostrarCompletado(cerrado, { sonar: alLlegarACero });
                this.avisarOtras({ tipo: "completado", sesion: cerrado, sonar: alLlegarACero });
            } else {
                // RF-43: venció con la página cerrada o la sesión vencida.
                avisos().info(`Tu pomodoro en «${cerrado.tarea.titulo}» terminó mientras no estabas. Se guardaron ${textoDuracion(cerrado.duracion_segundos)}.`);
            }
        } else if (alLlegarACero && conocido && respuesta.datos?.id !== conocido.id && this.aviso?.id !== conocido.id) {
            // Ya no está y no lo cerró esta consulta: lo cerró otra pestaña u otro equipo.
            // El aviso sale igual (RF-49), con los datos que tenía esta pestaña.
            this.mostrarCompletado({ ...conocido, duracion_segundos: conocido.duracion_planeada_segundos }, { sinCiclo: true, sonar: true });
        }

        if (respuesta.datos) this.establecer(respuesta.datos, antes, despues);
        else this.limpiar();
    },

    /** Guarda la sesión en curso y arranca la cuenta. */
    establecer(sesion, antesMs, despuesMs) {
        const nueva = !this.activo || this.activo.id !== sesion.id;
        if (this.descanso) this.quitarDescanso(); // un pomodoro nuevo termina el descanso, sin alarma
        this.activo = sesion;
        this.finMs = Date.parse(sesion.fin_planeado);
        this.desfaseMs = calcularDesfase(sesion.ahora, antesMs, despuesMs);
        if (nueva) this.avisoCinco = false;
        this.tic();
        this.ajustarLatido();
    },

    limpiar() {
        this.activo = null;
        if (!this.descanso) this.restante = 0;
        this.ajustarLatido();
    },

    tic() {
        const ahora = Date.now();
        // Cada tic (también en segundo plano, por el Web Worker) revisa si toca renovar la sesión.
        renovador.revisar({ hayAlgo: this.activo !== null || this.descanso !== null, esDemo: Alpine.store("sesion").esDemo });
        if (this.activo) {
            const falta = restanteMs(this.finMs, this.desfaseMs, ahora);
            this.restante = Math.max(0, falta);
            // «Quedan 5 minutos» se anuncia una vez, si el pomodoro dura más que eso.
            if (!this.avisoCinco && falta <= CINCO_MIN_MS && this.activo.duracion_planeada_segundos * 1000 > CINCO_MIN_MS) {
                this.avisoCinco = true;
                if (falta > CINCO_MIN_MS - 5000) this.anunciar("Quedan 5 minutos de pomodoro.");
            }
            if (falta <= -MARGEN_MS && ahora >= this.revisandoHasta) this.alLlegarACero();
        } else if (this.descanso) {
            const falta = this.descanso.fin - ahora; // el descanso usa solo el reloj local (RN-10)
            this.restante = Math.max(0, falta);
            if (falta <= 0) this.terminarDescanso();
        }
    },

    async alLlegarACero() {
        this.revisandoHasta = Infinity;
        try {
            await this.recuperar({ alLlegarACero: true });
        } finally {
            // Si el servidor dijo que aún faltaba (reloj adelantado), la cuenta ya se corrigió.
            // Para no preguntar cuatro veces por segundo si falla la red, se espera 3 s. Se
            // compara con la hora y no con setTimeout, que en segundo plano se frena.
            this.revisandoHasta = Date.now() + 3000;
        }
    },

    // ---------- Acciones del pomodoro ----------
    /** Lo llama el modal «Tomar tiempo» (y «Iniciar otro pomodoro») con la respuesta 201 (RF-40). */
    alIniciar(sesion, antesMs, despuesMs) {
        this.establecer(sesion, antesMs, despuesMs);
        this.anunciar(`Pomodoro iniciado en «${sesion.tarea.titulo}». Quedan ${textoRelojHablado(this.restante)}.`);
        this.avisarOtras({ tipo: "cambio" });
    },

    /** «Sí, terminar» de la confirmación (RF-44). Nunca suena: lo pidió el usuario. */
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

    /** «Iniciar otro pomodoro» del aviso «Descanso terminado»: en la misma tarea, con sus valores. */
    async iniciarOtro() {
        const aviso = this.aviso;
        if (!aviso || this.iniciandoOtro) return false;
        this.iniciandoOtro = true;
        const antes = Date.now();
        try {
            const { datos } = await iniciarPomodoro(aviso.tarea.id);
            this.responderAviso();
            this.alIniciar(datos, antes, Date.now());
            return true;
        } catch (error) {
            this.responderAviso();
            avisos().error(error.message); // 409: ya hay uno en curso o la tarea está completada; 404: no existe
            if (error.status === 409) this.recuperar();
            return false;
        } finally {
            this.iniciandoOtro = false;
        }
    },

    // ---------- Aviso al terminar (RF-49) ----------
    mostrarCompletado(sesion, { sinCiclo = false, sonar: debeSonar = false } = {}) {
        const datos = sinCiclo ? { ...sesion, completados_en_ciclo: undefined } : sesion;
        const conDescanso = !sinCiclo && Number.isInteger(sesion.descanso_minutos);
        this.aviso = {
            id: sesion.id,
            tipo: "trabajo",
            titulo: "Pomodoro completado",
            texto: textoCompletado(datos),
            descanso: conDescanso ? { minutos: sesion.descanso_minutos, largo: Boolean(sesion.descanso_largo), boton: textoBotonDescanso(sesion) } : null,
            tarea: sesion.tarea,
        };
        if (debeSonar) this.alertar(this.aviso);
    },

    /**
     * Sonido y aviso del sistema (RF-49). Los dos son opcionales y cada uno en UNA sola
     * pestaña: el aviso visible de la página ya salió antes de llamar aquí.
     */
    alertar(aviso) {
        const evento = `${aviso.tipo}:${aviso.id}`;
        if (this.permisoAvisos === "granted") {
            conTurno("aviso-sistema", evento, () => mostrarAvisoSistema(aviso.titulo, aviso.texto, evento)).catch(() => {});
        }
        // Solo compite por el turno una pestaña que PUEDE sonar: si esta tiene el sonido
        // bloqueado, suena otra que lo tenga activo.
        if (this.sonido.silenciado || this.sonido.volumen === 0 || estadoSonido() !== "listo") return;
        conTurno("alarma", evento, () => {
            if (this.aviso?.id !== aviso.id) return null; // ya lo respondió (en esta u otra pestaña)
            return sonar(aviso.tipo, { volumen: this.sonido.volumen });
        }).catch(() => {});
    },

    /** Cualquier respuesta al aviso (botón, ✕, Esc, clic por fuera) calla la alarma en todas las pestañas. */
    responderAviso() {
        const aviso = this.aviso;
        if (!aviso) return;
        this.aviso = null;
        this.callarAviso(aviso);
        this.avisarOtras({ tipo: "respondido", id: aviso.id });
    },
    callarAviso(aviso) {
        callar();
        cerrarAvisoSistema(`${aviso.tipo}:${aviso.id}`);
    },
    cerrarAviso() { this.responderAviso(); },

    // ---------- Descanso (RN-10) ----------
    claveDescanso() {
        const usuario = Alpine.store("sesion").id;
        return usuario ? `${PREFIJO_DESCANSO}${usuario}` : null;
    },
    /** «Iniciar descanso» del aviso «Pomodoro completado»: corto o largo según el ciclo (RN-12). */
    iniciarDescanso() {
        const aviso = this.aviso;
        if (!aviso?.descanso || this.activo) return;
        const descanso = {
            id: `${aviso.id}-descanso`,
            fin: Date.now() + aviso.descanso.minutos * 60 * 1000,
            minutos: aviso.descanso.minutos,
            largo: aviso.descanso.largo,
            tarea: { id: aviso.tarea.id, titulo: aviso.tarea.titulo },
        };
        const clave = this.claveDescanso();
        if (clave) escribirLocal(clave, JSON.stringify(descanso));
        this.aviso = null;
        this.callarAviso(aviso);
        this.establecerDescanso(descanso);
        this.anunciar(`${descanso.largo ? "Descanso largo" : "Descanso"} de ${descanso.minutos} minutos iniciado.`);
        this.avisarOtras({ tipo: "descanso", descanso, respondido: aviso.id });
    },
    establecerDescanso(descanso) {
        this.descanso = descanso;
        this.tic();
        this.ajustarLatido();
    },
    quitarDescanso() {
        this.descanso = null;
        if (!this.activo) this.restante = 0;
        const clave = this.claveDescanso();
        if (clave) escribirLocal(clave, null);
        this.ajustarLatido();
    },
    /** «Saltar descanso»: no se guarda nada ni cambia el ciclo (RN-10). */
    saltarDescanso() {
        if (!this.descanso) return;
        this.quitarDescanso();
        this.anunciar("Descanso saltado.");
        this.avisarOtras({ tipo: "descanso-fin" });
    },
    /** El descanso llegó a cero: aviso, alarma distinta y aviso del sistema. Nada arranca solo. */
    terminarDescanso() {
        const descanso = this.descanso;
        this.quitarDescanso();
        this.aviso = {
            id: descanso.id,
            tipo: "descanso",
            titulo: "Descanso terminado",
            texto: textoDescansoTerminado(descanso),
            descanso: null,
            tarea: descanso.tarea,
        };
        this.alertar(this.aviso);
    },
    /** Al cargar la página: el descanso que seguía corriendo, o el que terminó sin nadie mirando. */
    recuperarDescanso(usuario) {
        const clave = `${PREFIJO_DESCANSO}${usuario}`;
        const guardado = leerLocal(clave);
        if (guardado === null) return;
        const descanso = leerDescanso(guardado);
        if (!descanso || this.activo) { escribirLocal(clave, null); return; }
        if (descanso.fin > Date.now()) {
            if (this.descanso?.id !== descanso.id) this.establecerDescanso(descanso);
            return;
        }
        escribirLocal(clave, null);
        if (!this.descanso && Date.now() - descanso.fin < DOCE_HORAS_MS) {
            avisos().info(`Tu descanso terminó mientras no estabas. Cuando quieras, sigue con «${descanso.tarea.titulo}».`);
        }
    },

    // ---------- Sonido y avisos del sistema ----------
    cambiarSonido(cambios) {
        this.sonido = leerPreferenciasSonido(JSON.stringify({ ...this.sonido, ...cambios }));
        escribirLocal(CLAVE_SONIDO, JSON.stringify(this.sonido));
        if (this.sonido.silenciado || this.sonido.volumen === 0) callar();
        else cambiarVolumenSonando(this.sonido.volumen);
    },
    /** «Probar sonido»: suena una vez con el volumen elegido (también si está silenciado). */
    probarSonido(tipo) {
        activarSonido(); // el clic de «Probar» es el gesto que el navegador pide
        sonar(tipo, { volumen: this.sonido.volumen, repetir: false });
    },
    activarSonido({ anunciar = false } = {}) {
        this.anunciarSonido = anunciar;
        activarSonido();
    },
    async activarAvisos() {
        this.permisoAvisos = await pedirPermisoAvisos();
        return this.permisoAvisos;
    },
    vigilarPermiso() {
        // Si el usuario cambia el permiso desde el candado de la barra de direcciones.
        navigator.permissions?.query({ name: "notifications" })
            .then((estado) => { estado.addEventListener("change", () => { this.permisoAvisos = permisoAvisos(); }); })
            .catch(() => {});
    },

    anunciar(texto) {
        // Vaciar y volver a escribir: así el lector repite un texto igual al anterior.
        this.anuncio = "";
        setTimeout(() => { this.anuncio = texto; }, 50);
    },

    // ---------- Varias pestañas (SDD §2.4) ----------
    avisarOtras(mensaje) { this.canal?.postMessage(mensaje); },
    alMensaje(mensaje) {
        const tipo = mensaje?.tipo;
        if (tipo === "completado" && this.activo && this.activo.id === mensaje.sesion.id) {
            this.limpiar();
            this.mostrarCompletado(mensaje.sesion, { sonar: mensaje.sonar });
            return;
        }
        // El aviso «sin ciclo» de esta pestaña se completa con los datos de la que lo cerró.
        if (tipo === "completado" && this.aviso?.id === mensaje.sesion.id) {
            this.mostrarCompletado(mensaje.sesion);
            return;
        }
        if (tipo === "respondido") {
            if (this.aviso?.id === mensaje.id) {
                const aviso = this.aviso;
                this.aviso = null;
                this.callarAviso(aviso);
            }
            return;
        }
        if (tipo === "descanso") {
            if (this.aviso?.id === mensaje.respondido) {
                const aviso = this.aviso;
                this.aviso = null;
                this.callarAviso(aviso);
            }
            const descanso = leerDescanso(JSON.stringify(mensaje.descanso));
            if (descanso && !this.activo) this.establecerDescanso(descanso);
            return;
        }
        if (tipo === "descanso-fin") {
            if (this.descanso) {
                this.descanso = null;
                if (!this.activo) this.restante = 0;
                this.ajustarLatido();
            }
            return;
        }
        this.recuperar();
    },
};

/**
 * PARTE del componente "tareas" (se une en tareas.js con combinar()): la barra fija abajo,
 * la confirmación de «Terminar», el aviso al terminar y el modal «Sonido y avisos». Va en el
 * mismo componente que la lista porque comparte el pie fijo con «Nueva tarea» y el foco.
 */
export function barraPomodoro() {
    return {
        textoConfirmarTerminar: "",
        ajusteVolumen: 70, // copia para el x-model del modal «Sonido y avisos»
        ajusteSilenciado: false,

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
        get enDescanso() { return !this.$store.pomodoro.hayActivo && this.$store.pomodoro.hayDescanso; },
        get hayBarra() { return this.$store.pomodoro.hayActivo || this.$store.pomodoro.hayDescanso; },
        get claseBarra() { return this.enDescanso ? "barra-pomodoro barra-pomodoro--descanso" : "barra-pomodoro"; },
        get textoEstadoBarra() {
            const p = this.$store.pomodoro;
            if (p.activo) return `Trabajando · Pomodoro ${p.activo.numero_en_ciclo} de ${p.activo.pomodoros_por_ciclo}`;
            return p.descanso ? textoEstadoDescanso(p.descanso) : "";
        },
        get relojBarra() { return this.$store.pomodoro.reloj; },
        get tareaBarra() {
            const p = this.$store.pomodoro;
            return p.activo || !p.descanso ? p.tituloTarea : `Después: «${p.descanso.tarea.titulo}»`;
        },
        get anuncioPomodoro() { return this.$store.pomodoro.anuncio; },
        /** Duración total y transcurrida (para la barra de avance) del pomodoro o del descanso. */
        get totalMs() {
            const p = this.$store.pomodoro;
            if (p.activo) return p.activo.duracion_planeada_segundos * 1000;
            return p.descanso ? p.descanso.minutos * 60 * 1000 : 1;
        },
        get minutosPlaneados() { return this.hayBarra ? Math.round(this.totalMs / 60000) : 0; },
        get minutosHechos() {
            if (!this.hayBarra) return 0;
            return Math.max(0, Math.floor((this.totalMs - this.$store.pomodoro.restante) / 60000));
        },
        get etiquetaAvance() { return this.enDescanso ? "Avance del descanso" : "Avance del pomodoro"; },
        get textoAvance() { return `Quedan ${this.$store.pomodoro.relojHablado}`; },
        /** x-effect: la barra de avance crece con una variable CSS (la CSP no deja style="" en el HTML). */
        pintarAvance() {
            const avance = this.hayBarra ? Math.min(1, Math.max(0, 1 - this.$store.pomodoro.restante / this.totalMs)) : 0;
            this.$refs.avancePomodoro?.style.setProperty("--avance", avance.toFixed(4));
        },
        /** El tiempo restante de la lista lleva a la barra (guía §5). */
        irABarra() {
            this.cerrarMenu();
            this.cerrarDialogo("dialogoDetalle");
            this.$nextTick(() => this.$refs.barraPomodoro?.focus());
        },
        enfocarBarra() {
            this.$nextTick(() => {
                const barra = this.$refs.barraPomodoro;
                if (barra && barra.offsetParent !== null) barra.focus();
                else this.devolverFoco();
            });
        },

        // ---------- Sonido bloqueado y avisos del sistema, dentro de la barra ----------
        get muestraSonidoBloqueado() { return this.$store.pomodoro.sonidoBloqueado; },
        get muestraActivarAvisos() { return this.$store.pomodoro.permisoAvisos === "default"; },
        get hayExtrasBarra() { return this.muestraSonidoBloqueado || this.muestraActivarAvisos; },
        get etiquetaBotonSonido() {
            const s = this.$store.pomodoro.sonido;
            return s.silenciado || s.volumen === 0 ? "Sonido y avisos (alarmas silenciadas)" : "Sonido y avisos";
        },
        get sonidoSilenciado() { const s = this.$store.pomodoro.sonido; return s.silenciado || s.volumen === 0; },
        activarSonidoBarra() {
            this.$store.pomodoro.activarSonido({ anunciar: true });
            this.$refs.barraPomodoro?.focus(); // el botón va a desaparecer: el foco no se pierde
        },
        async activarAvisosBarra() {
            const permiso = await this.$store.pomodoro.activarAvisos();
            this.$store.pomodoro.anunciar(this.textoResultadoPermiso(permiso));
            this.enfocarBarra();
        },
        textoResultadoPermiso(permiso) {
            if (permiso === "granted") return "Avisos del sistema activados.";
            if (permiso === "denied") return "Bloqueaste los avisos del sistema. El aviso dentro de la página sale igual.";
            return "Los avisos del sistema siguen sin activar.";
        },

        // ---------- Modal «Sonido y avisos» ----------
        abrirSonido() {
            const s = this.$store.pomodoro.sonido;
            this.ajusteVolumen = s.volumen;
            this.ajusteSilenciado = s.silenciado;
            this.cerrarMenu?.();
            this.recordarFoco();
            this.$refs.dialogoSonido.showModal(); // foco en «Listo» (autofocus)
        },
        cerrarSonido() { this.cerrarDialogo("dialogoSonido"); },
        alCambiarVolumen() { this.$store.pomodoro.cambiarSonido({ volumen: Number(this.ajusteVolumen) }); },
        alCambiarSilenciado() { this.$store.pomodoro.cambiarSonido({ silenciado: this.ajusteSilenciado }); },
        get textoVolumen() { return `${this.ajusteVolumen} %`; },
        probarTrabajo() { this.$store.pomodoro.probarSonido("trabajo"); },
        probarDescanso() { this.$store.pomodoro.probarSonido("descanso"); },
        get textoEstadoSonido() {
            const p = this.$store.pomodoro;
            if (p.estadoSonido === "sin-soporte") return "Este navegador no puede reproducir las alarmas. El aviso en pantalla sale igual.";
            if (p.sonido.silenciado || p.sonido.volumen === 0) return "Las alarmas están silenciadas. El aviso en pantalla sale igual.";
            if (p.estadoSonido === "bloqueado") return "El navegador bloqueó el sonido hasta que hagas clic en la página.";
            return "Las alarmas suenan al terminar el trabajo y el descanso, hasta que respondas (máximo 30 segundos).";
        },
        get textoEstadoAvisos() {
            const permiso = this.$store.pomodoro.permisoAvisos;
            if (permiso === "granted") return "Activados: te llega un aviso del sistema aunque estés en otra pestaña o programa.";
            if (permiso === "denied") return "Bloqueaste los avisos para este sitio. Puedes permitirlos desde el candado de la barra de direcciones.";
            if (permiso === "sin-soporte") return "Este navegador no permite avisos del sistema.";
            return "Te avisa aunque estés en otra pestaña o programa. El navegador te pedirá permiso.";
        },
        async activarAvisosModal() {
            const permiso = await this.$store.pomodoro.activarAvisos();
            this.$store.pomodoro.anunciar(this.textoResultadoPermiso(permiso));
            this.$nextTick(() => this.$refs.listoSonido?.focus()); // el botón desaparece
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

        /** «Saltar descanso»: la barra desaparece y el foco va a «Nueva tarea». */
        saltarDescanso() {
            this.$store.pomodoro.saltarDescanso();
            this.focoAlCerrar = null;
            queueMicrotask(() => this.devolverFoco());
        },

        // ---------- Aviso al terminar (RF-49) ----------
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
                // Se abre cuando Alpine ya puso los botones de ESTE aviso: así el foco va a su
                // botón principal (autofocus). queueMicrotask y no $nextTick: $nextTick usa
                // setTimeout, que en una pestaña oculta se frena hasta un minuto.
                queueMicrotask(() => {
                    if (this.$store.pomodoro.aviso && !dialogoAviso.open) dialogoAviso.showModal();
                });
            }
            if (!aviso && dialogoAviso?.open) dialogoAviso.close();
        },
        get hayAvisoPomodoro() { return this.$store.pomodoro.aviso !== null; },
        get tituloAvisoPomodoro() { return this.$store.pomodoro.aviso?.titulo ?? ""; },
        get textoAvisoPomodoro() { return this.$store.pomodoro.aviso?.texto ?? ""; },
        /** Qué botones lleva el aviso: descanso por iniciar, otro pomodoro o solo «Entendido». */
        get avisoOfreceDescanso() { return Boolean(this.$store.pomodoro.aviso?.descanso); },
        get avisoOfreceOtro() { return this.$store.pomodoro.aviso?.tipo === "descanso"; },
        get avisoSoloEntendido() { return !this.avisoOfreceDescanso && !this.avisoOfreceOtro; },
        get textoBotonDescanso() { return this.$store.pomodoro.aviso?.descanso?.boton ?? ""; },
        get iconoAvisoDescanso() { return this.$store.pomodoro.aviso?.tipo === "descanso"; },
        get iniciandoOtro() { return this.$store.pomodoro.iniciandoOtro; },
        get textoIniciarOtro() { return this.$store.pomodoro.iniciandoOtro ? "Iniciando…" : "Iniciar otro pomodoro"; },
        /**
         * «Ahora no» y «Entendido»: se responde en el store PRIMERO y después se cierra. Con la
         * pestaña oculta, Chrome demora el evento «close» del diálogo (probado): si la respuesta
         * dependiera de él, el aviso quedaría vivo y la alarma seguiría en las demás pestañas.
         */
        cerrarAvisoPomodoro() {
            this.$store.pomodoro.cerrarAviso();
            this.cerrarDialogo("dialogoAvisoPomodoro");
        },
        iniciarDescansoAviso() {
            this.$store.pomodoro.iniciarDescanso();
            this.focoAlCerrar = this.$refs.barraPomodoro; // el foco va a la barra del descanso
            this.cerrarDialogo("dialogoAvisoPomodoro");
        },
        async iniciarOtroAviso() {
            // El destino del foco se fija ANTES: el aviso se cierra solo en cuanto llega la respuesta.
            this.focoAlCerrar = this.$refs.barraPomodoro;
            const inicio = await this.$store.pomodoro.iniciarOtro();
            if (!inicio) this.focoAlCerrar = null; // falló: no hay barra, el foco va a «Nueva tarea»
            this.cerrarDialogo("dialogoAvisoPomodoro");
            this.cargar(); // la lista muestra el tiempo en su tarea (o el cambio, si falló)
        },
        /** @close del aviso: con ✕, el botón, Esc o un clic por fuera, el store se limpia y la alarma calla. */
        alCerrarAvisoPomodoro() {
            // Un «close» atrasado no debe descartar un aviso NUEVO que ya volvió a abrir el diálogo.
            if (this.$refs.dialogoAvisoPomodoro?.open) return;
            this.$store.pomodoro.cerrarAviso();
            // Chrome envía «close» en el mismo instante del cierre, antes de que Alpine muestre la
            // barra del descanso o del pomodoro nuevo: el foco se devuelve justo después.
            this.$nextTick(() => this.devolverFoco());
        },
    };
}
