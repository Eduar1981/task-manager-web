// main.js — Punto de entrada del frontend (SDD §2.4).
// Registra los componentes y arranca Alpine. Se carga con <script type="module">:
// así podemos usar import/export en el navegador, igual que en el servidor.
//
// Alpine se importa desde public/vendor (versión CSP, alojada localmente: ADR-008 y ADR-015).

import Alpine from "../vendor/alpine-csp.esm.min.js";
import { avisos, storeAvisos } from "./componentes/avisos.js";
import { tareas } from "./componentes/tareas.js";
import { conexion } from "./componentes/conexion.js";
import { sesion, storeSesion } from "./componentes/sesion.js";
import { storePomodoro } from "./componentes/pomodoro.js";
import { demo } from "./componentes/demo.js";
import { instalarModales } from "./utilidades/modales.js";

Alpine.store("avisos", storeAvisos); // estado compartido: this.$store.avisos
Alpine.store("sesion", storeSesion); // usuario de la sesión: this.$store.sesion (etapa 7)
Alpine.store("pomodoro", storePomodoro); // pomodoro en curso: this.$store.pomodoro (iteración 11)
Alpine.data("avisos", avisos);
Alpine.data("tareas", tareas);
Alpine.data("conexion", conexion);
Alpine.data("sesion", sesion);
Alpine.data("demo", demo); // banda y aviso de la cuenta demo (iteración 9, paso 5)
Alpine.start();

// Cierre con clic por fuera y alto visible de la pantalla, para TODOS los modales (RF-38).
instalarModales();

// Service Worker (ADR-017): si luego se abre o recarga Enfoque sin internet, el navegador
// muestra nuestra página "Sin conexión" en vez de la suya. Se registra al cargar la app;
// si el navegador no lo soporta, la app funciona igual.
if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/sw.js").catch(() => {
        // Sin Service Worker solo se pierde la página sin conexión; no se molesta al usuario.
    });
}
