// sesion.js — Usuario de la barra superior y "Cerrar sesión" (guía §5, RF-07, RF-08).

import { cerrarSesion, usuarioActual } from "../api.js";
import { CLAVE_AVISO, CLAVE_SALUDO } from "./auth.js";
import { saludar } from "../utilidades/saludo.js";

/** Estado compartido: el usuario de la sesión (lo usa el borrador del formulario). */
export const storeSesion = { id: "", nombre: "" };

export function sesion() {
    return {
        saliendo: false,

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
                const { datos } = await usuarioActual();
                this.$store.sesion.id = datos.id;
                this.$store.sesion.nombre = datos.nombre;
                if (debeSaludar) this.$store.avisos.exito(saludar(datos.nombre)); // "Hola, Eduar, buenos días."
            } catch {
                // Sin red: el nombre no se muestra, la app sigue. (Un 401 ya lleva a la página 401.)
            }
        },
        get nombre() { return this.$store.sesion.nombre; },
        get hayNombre() { return this.$store.sesion.nombre !== ""; },
        /** El modal «Sonido y avisos» vive en el componente de la lista: se le pide con un evento. */
        abrirSonido() { window.dispatchEvent(new CustomEvent("abrir-sonido")); },
        get textoSalir() { return this.saliendo ? "Cerrando…" : "Cerrar sesión"; },

        async salir() {
            this.saliendo = true;
            try {
                await cerrarSesion();
            } catch (error) {
                this.saliendo = false;
                this.$store.avisos.error(error.message);
                return;
            }
            // En un computador compartido, el siguiente usuario no debe ver borradores de este.
            // Tampoco su descanso en curso (RN-10, iteración 11).
            Object.keys(localStorage).filter((k) => k.startsWith("tareas:borrador:") || k.startsWith("tareas:descanso:")).forEach((k) => localStorage.removeItem(k));
            window.location.assign("/login.html");
        },
    };
}
