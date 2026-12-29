// demo.js — Banda de la demo y aviso «La demo terminó» (iteración 9, paso 5, RF-59, guía §5).
//
// Solo hace algo en una cuenta demo: sesion.js avisa con el evento "demo-iniciada" cuando
// /auth/me dice es_demo: true. Con la demo apagada (o con una cuenta real) la banda no aparece
// y la página queda igual que antes.
//
// El tiempo se cuenta con el reloj del SERVIDOR (Date.now() + desfaseMs, como el pomodoro):
// un navegador con la hora adelantada no termina la demo antes de tiempo.

import { crearDemo, salirDeDemoTerminada } from "../api.js";
import { CLAVE_SALUDO } from "./auth.js";
import { borrarDatosLocales } from "./sesion.js";
import { anuncioAviso, faseDemo, horaDeVencimiento, textosBanda } from "../utilidades/demo.js";

const CADA_MS = 1000;

export function demo() {
    return {
        ahora: Date.now(),
        reloj: null,
        avisado: false, // el aviso de los 5 minutos se anuncia una sola vez
        anuncio: "",
        terminada: false,
        ocupado: false, // «Probar otra demo» o «Volver al inicio» en curso
        accion: "", // cuál de los dos: cambia su texto
        mensaje: "",
        saliendo: false, // va a cambiar de página: el aviso ya no se vuelve a abrir

        init() {
            // --alto-banda: los avisos (toasts) bajan lo que mida la banda, para que no los tape.
            const banda = this.$refs.banda;
            const medir = () => document.documentElement.style.setProperty(
                "--alto-banda", `${Math.ceil(banda.getBoundingClientRect().height)}px`);
            if ("ResizeObserver" in window) new ResizeObserver(medir).observe(banda);
            // Al volver a la pestaña el reloj se revisa ya (el navegador frena los intervalos
            // de las pestañas ocultas).
            document.addEventListener("visibilitychange", () => {
                if (document.visibilityState === "visible" && this.reloj) this.revisar();
            });
        },

        /** Evento "demo-iniciada" (sesion.js): empieza a contar. */
        arrancar() {
            if (this.reloj) return;
            this.revisar();
            if (!this.terminada) this.reloj = setInterval(() => this.revisar(), CADA_MS);
        },

        get esDemo() { return this.$store.sesion.esDemo; },
        get estado() {
            const vence = Date.parse(this.$store.sesion.venceEn);
            return faseDemo(vence, this.ahora + this.$store.sesion.desfaseMs);
        },
        get hora() { return horaDeVencimiento(this.$store.sesion.venceEn); },
        get textos() { return textosBanda(this.estado, this.hora); },
        get textoLargo() { return this.textos.largo; },
        get textoCorto() { return this.textos.corto; },
        /** En los últimos 5 minutos la banda cambia de color Y de icono (nunca solo color). */
        get enAviso() { return this.estado.fase === "aviso"; },
        get enNormal() { return !this.enAviso; },
        get claseBanda() { return { "banda-demo--aviso": this.enAviso }; },

        revisar() {
            this.ahora = Date.now();
            const { fase, minutos } = this.estado;
            if (fase === "aviso" && !this.avisado) {
                this.avisado = true;
                this.anuncio = anuncioAviso(minutos, this.hora);
            }
            if (fase === "terminada") this.terminar();
        },

        /** Se acabó el tiempo (reloj) o el servidor respondió 401 (evento "demo-terminada"). */
        terminar() {
            clearInterval(this.reloj);
            if (this.terminada) return;
            this.terminada = true;
            const dialogo = this.$refs.dialogoTerminada;
            if (!dialogo.open) dialogo.showModal();
        },

        // El aviso no se cierra con Esc ni con clic por fuera (no lleva data-cierre-fuera): la
        // demo ya no sirve y hay que elegir una de las dos salidas. Si el navegador lo cierra
        // igual (en Chrome, un segundo Esc seguido), se vuelve a abrir.
        impedirCierre(evento) { evento.preventDefault(); },
        alCerrar() {
            if (!this.saliendo) this.$refs.dialogoTerminada.showModal();
        },

        get hayMensaje() { return this.mensaje !== ""; },
        get textoOtra() { return this.accion === "otra" ? "Creando tu demo…" : "Probar otra demo"; },
        get textoVolver() { return this.accion === "volver" ? "Saliendo…" : "Volver al inicio"; },
        get cargandoOtra() { return this.accion === "otra"; },

        /** «Probar otra demo»: cierra la vieja (si queda) y entra a una nueva, con datos de ejemplo. */
        async probarOtra() {
            if (this.ocupado) return;
            this.ocupado = true;
            this.accion = "otra";
            this.mensaje = "";
            await salirDeDemoTerminada();
            try {
                await crearDemo();
            } catch (error) {
                // 429 (demasiadas demos desde esta conexión) o 503 (demo llena): se dice aquí mismo.
                this.ocupado = false;
                this.accion = "";
                this.mensaje = error.message;
                return;
            }
            sessionStorage.setItem(CLAVE_SALUDO, "1"); // «Hola, Visitante…», como al entrar la primera vez
            this.irA("/");
        },

        /** «Volver al inicio»: a la pantalla de inicio de sesión, sin la cookie de la demo. */
        async volverAlInicio() {
            if (this.ocupado) return;
            this.ocupado = true;
            this.accion = "volver";
            await salirDeDemoTerminada();
            this.irA("/login.html");
        },

        irA(pagina) {
            this.saliendo = true;
            borrarDatosLocales();
            window.location.assign(pagina);
        },
    };
}
