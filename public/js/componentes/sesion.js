// sesion.js — Usuario de la barra superior y "Cerrar sesión" (guía §5, RF-07, RF-08).

import { cerrarSesion, usuarioActual } from "../api.js";
import { CLAVE_AVISO } from "./auth.js";

/** Estado compartido: el usuario de la sesión (lo usa el borrador del formulario). */
export const storeSesion = { id: "", nombre: "" };

export function sesion() {
    return {
        saliendo: false,

        async init() {
            // Mensaje que dejó el login o el registro ("Hola, Ana.", "Cuenta creada…").
            const aviso = sessionStorage.getItem(CLAVE_AVISO);
            if (aviso) {
                sessionStorage.removeItem(CLAVE_AVISO);
                this.$store.avisos.exito(aviso);
            }
            try {
                const { datos } = await usuarioActual();
                this.$store.sesion.id = datos.id;
                this.$store.sesion.nombre = datos.nombre;
            } catch {
                // Sin red: el nombre no se muestra, la app sigue. (Un 401 ya lleva a la página 401.)
            }
        },
        get nombre() { return this.$store.sesion.nombre; },
        get hayNombre() { return this.$store.sesion.nombre !== ""; },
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
            Object.keys(localStorage).filter((k) => k.startsWith("tareas:borrador:")).forEach((k) => localStorage.removeItem(k));
            window.location.assign("/login.html");
        },
    };
}
