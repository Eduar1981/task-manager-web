// sesion.js — Usuario de la barra superior y "Cerrar sesión" (guía §5, RF-07, RF-08).
// Demo (iteración 9, paso 5): en una cuenta demo el botón dice «Salir de la demo» y pide confirmar.

import { activarModoDemo, cerrarSesion, usuarioActual } from "../api.js";
import { CLAVE_AVISO, CLAVE_SALUDO } from "./auth.js";
import { saludar } from "../utilidades/saludo.js";
import { guardarPantalla, olvidarPantalla } from "../utilidades/volver.js";

/**
 * Estado compartido: el usuario de la sesión (lo usa el borrador del formulario).
 * esDemo, venceEn y desfaseMs los lee la banda de la demo (componentes/demo.js).
 */
export const storeSesion = { id: "", nombre: "", esDemo: false, venceEn: "", desfaseMs: 0 };

/**
 * En un computador compartido, el siguiente usuario no debe ver borradores de este.
 * Tampoco su descanso en curso (RN-10, iteración 11). También al dejar una demo (paso 5).
 */
export function borrarDatosLocales() {
    Object.keys(localStorage).filter((k) => k.startsWith("tareas:borrador:") || k.startsWith("tareas:descanso:")).forEach((k) => localStorage.removeItem(k));
}

export function sesion() {
    return {
        saliendo: false,
        abrioSalir: null, // el botón que abrió «¿Salir de la demo?», para devolverle el foco

        async init() {
            // Mensaje que dejó el registro ("Cuenta creada. Bienvenido, Ana.").
            const aviso = sessionStorage.getItem(CLAVE_AVISO);
            if (aviso) {
                sessionStorage.removeItem(CLAVE_AVISO);
                this.$store.avisos.exito(aviso);
            }
            // Se lee y se borra ANTES de pedir el usuario: al recargar la página no vuelve a saludar.
            const debeSaludar = sessionStorage.getItem(CLAVE_SALUDO) !== null;
            sessionStorage.removeItem(CLAVE_SALUDO);
            try {
                const { datos, desfaseMs } = await usuarioActual();
                this.$store.sesion.id = datos.id;
                this.$store.sesion.nombre = datos.nombre;
                guardarPantalla(sessionStorage, datos.id, location); // ADR-024: si vence, se vuelve aquí
                if (datos.es_demo) {
                    // Desde aquí un 401 abre «La demo terminó» en vez de la página 401.
                    activarModoDemo();
                    this.$store.sesion.venceEn = datos.vence_en;
                    this.$store.sesion.desfaseMs = desfaseMs;
                    this.$store.sesion.esDemo = true;
                    window.dispatchEvent(new CustomEvent("demo-iniciada"));
                }
                if (debeSaludar) this.$store.avisos.exito(saludar(datos.nombre)); // "Hola, Eduar, buenos días."
            } catch {
                // Sin red: el nombre no se muestra, la app sigue. (Un 401 ya lleva a la página 401.)
            }
        },
        get nombre() { return this.$store.sesion.nombre; },
        get hayNombre() { return this.$store.sesion.nombre !== ""; },
        get esDemo() { return this.$store.sesion.esDemo; },
        /** El modal «Sonido y avisos» vive en el componente de la lista: se le pide con un evento. */
        abrirSonido() { window.dispatchEvent(new CustomEvent("abrir-sonido")); },
        get textoSalir() {
            if (this.esDemo) return this.saliendo ? "Saliendo…" : "Salir de la demo";
            return this.saliendo ? "Cerrando…" : "Cerrar sesión";
        },
        get claseSalir() { return { "usuario__salir--demo": this.esDemo }; },
        /** En la demo el botón abre un modal: los lectores de pantalla lo anuncian. */
        get popupSalir() { return this.esDemo ? "dialog" : null; },

        /** «Cerrar sesión» sale enseguida; «Salir de la demo» pregunta antes (paso 5). */
        salir(evento) {
            if (!this.esDemo) return this.cerrar();
            this.abrioSalir = evento?.currentTarget ?? null;
            this.$refs.dialogoSalirDemo.showModal();
        },
        cancelarSalirDemo() { this.$refs.dialogoSalirDemo.close(); },
        confirmarSalirDemo() {
            this.$refs.dialogoSalirDemo.close();
            this.cerrar();
        },
        /** Al cerrar el modal (✕, Esc, clic por fuera o «Seguir en la demo») el foco vuelve al botón. */
        devolverFocoSalir() {
            if (!this.saliendo) this.abrioSalir?.focus();
            this.abrioSalir = null;
        },

        async cerrar() {
            this.saliendo = true;
            try {
                await cerrarSesion();
            } catch (error) {
                this.saliendo = false;
                this.$store.avisos.error(error.message);
                return;
            }
            borrarDatosLocales();
            olvidarPantalla(sessionStorage); // salió a propósito: la próxima vez, desde el inicio
            window.location.assign("/login.html");
        },
    };
}
