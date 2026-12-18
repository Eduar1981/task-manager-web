// main.js — Punto de entrada del frontend (SDD §2.4).
// Registra los componentes y arranca Alpine. Se carga con <script type="module">:
// así podemos usar import/export en el navegador, igual que en el servidor.
//
// Alpine se importa desde public/vendor (versión CSP, alojada localmente: ADR-008 y ADR-015).

import Alpine from "../vendor/alpine-csp.esm.min.js";
import { avisos, storeAvisos } from "./componentes/avisos.js";
import { tareas } from "./componentes/tareas.js";

Alpine.store("avisos", storeAvisos); // estado compartido: this.$store.avisos
Alpine.data("avisos", avisos);
Alpine.data("tareas", tareas);
Alpine.start();
