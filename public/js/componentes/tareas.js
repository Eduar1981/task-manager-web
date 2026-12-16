// tareas.js — Componente Alpine de la lista de tareas (P-03, P-04).
// Alpine.data("tareas", tareas): el HTML usa x-data="tareas" y solo lee
// propiedades y llama métodos de este objeto. La lógica vive aquí y no en el
// HTML (ADR-009), que además es lo que exige la versión CSP de Alpine.
//
// Idea clave de Alpine: el estado es REACTIVO. Cuando cambias this.tareas o
// this.estado, Alpine vuelve a pintar solo las partes del HTML que los usan.
// No hay que buscar elementos con getElementById ni armar HTML a mano.

import { listarTareas } from "../api.js";

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sept", "oct", "nov", "dic"];
const PRIORIDADES = { alta: "Alta", media: "Media", baja: "Baja" };
const POR_PAGINA_VALIDOS = [10, 20, 50];
const ORDENES_VALIDOS = ["titulo", "prioridad", "fecha_fin_estimada"];
// "Ordenar por" en móvil: cada opción equivale a un orden + dirección de la API.
const OPCIONES_ORDEN_MOVIL = {
    "": { orden: "", dir: "asc" },
    titulo: { orden: "titulo", dir: "asc" },
    prioridad: { orden: "prioridad", dir: "desc" },
    fecha: { orden: "fecha_fin_estimada", dir: "asc" },
};

/** "2026-12-09" → "9 dic" (y el año si no es el actual). Sin new Date(): evita líos de zona horaria. */
function fechaCorta(aaaaMmDd) {
    const [anio, mes, dia] = aaaaMmDd.slice(0, 10).split("-").map(Number);
    const texto = `${dia} ${MESES[mes - 1]}`;
    return anio === new Date().getFullYear() ? texto : `${texto} ${anio}`;
}

export function tareas() {
    return {
        // ---------- Estado ----------
        tareas: [],
        meta: { pagina: 1, por_pagina: 20, total: 0, total_paginas: 0 },
        estado: "cargando", // "cargando" | "listo" | "error"
        mensajeError: "",
        buscar: "",
        completada: "", // "" (todas) | "false" (pendientes) | "true" (completadas)
        orden: "", // "" = orden por defecto (RF-18)
        dir: "asc",
        ordenMovil: "",
        pagina: 1,
        porPagina: 20,
        temporizador: null,
        peticionActual: 0,

        // Alpine llama a init() solo, al arrancar el componente.
        init() {
            this.leerUrl();
            this.cargar();
        },

        // ---------- Datos ----------
        async cargar() {
            // Si el usuario escribe rápido, pueden salir varias peticiones; solo
            // vale la última (si una vieja llega tarde, se ignora).
            const numero = ++this.peticionActual;
            this.estado = "cargando";
            this.escribirUrl();
            try {
                const respuesta = await listarTareas(this);
                if (numero !== this.peticionActual) return;
                this.tareas = respuesta.datos;
                this.meta = respuesta.meta;
                this.estado = "listo";
                // Si borraron tareas y la página quedó vacía, volver a la última que existe.
                if (this.tareas.length === 0 && this.pagina > 1 && this.meta.total_paginas > 0) {
                    this.pagina = this.meta.total_paginas;
                    this.cargar();
                }
            } catch (error) {
                if (numero !== this.peticionActual) return;
                this.mensajeError = error.message;
                this.estado = "error";
            }
        },

        // ---------- Acciones del usuario ----------
        /** Buscador (RF-36): espera 300 ms después de la última tecla y vuelve a la página 1. */
        alEscribir() {
            clearTimeout(this.temporizador);
            this.temporizador = setTimeout(() => {
                this.pagina = 1;
                this.cargar();
            }, 300);
        },
        limpiarBusqueda() {
            clearTimeout(this.temporizador);
            this.buscar = "";
            this.pagina = 1;
            this.cargar();
            this.$refs.buscador.focus();
        },
        filtrar(valor) {
            this.completada = valor;
            this.pagina = 1;
            this.cargar();
        },
        verTodas() {
            this.filtrar("");
        },
        /** Encabezado de la tabla (RF-26): 1.er clic asc, 2.º desc, 3.º vuelve al orden por defecto. */
        ordenarPor(columna) {
            if (this.orden !== columna) {
                this.orden = columna;
                this.dir = "asc";
            } else if (this.dir === "asc") {
                this.dir = "desc";
            } else {
                this.orden = "";
                this.dir = "asc";
            }
            this.sincronizarOrdenMovil();
            this.pagina = 1;
            this.cargar();
        },
        /** Selector "Ordenar por" de móvil. */
        alCambiarOrdenMovil() {
            const opcion = OPCIONES_ORDEN_MOVIL[this.ordenMovil] ?? OPCIONES_ORDEN_MOVIL[""];
            this.orden = opcion.orden;
            this.dir = opcion.dir;
            this.pagina = 1;
            this.cargar();
        },
        alCambiarPorPagina() {
            this.porPagina = Number(this.porPagina);
            this.pagina = 1;
            this.cargar();
        },
        paginaAnterior() {
            if (this.pagina > 1) {
                this.pagina--;
                this.cargar();
            }
        },
        paginaSiguiente() {
            if (this.pagina < this.meta.total_paginas) {
                this.pagina++;
                this.cargar();
            }
        },
        reintentar() {
            this.cargar();
        },

        // ---------- La URL guarda el estado (RF-36): recargar no pierde nada ----------
        leerUrl() {
            const p = new URLSearchParams(location.search);
            this.buscar = (p.get("buscar") ?? "").slice(0, 100);
            this.completada = ["true", "false"].includes(p.get("completada")) ? p.get("completada") : "";
            this.orden = ORDENES_VALIDOS.includes(p.get("orden")) ? p.get("orden") : "";
            this.dir = this.orden && p.get("dir") === "desc" ? "desc" : "asc";
            this.pagina = Math.max(1, Number.parseInt(p.get("pagina"), 10) || 1);
            const porPagina = Number(p.get("por_pagina"));
            this.porPagina = POR_PAGINA_VALIDOS.includes(porPagina) ? porPagina : 20;
            this.sincronizarOrdenMovil();
        },
        escribirUrl() {
            const p = new URLSearchParams();
            if (this.buscar.trim()) p.set("buscar", this.buscar.trim());
            if (this.completada) p.set("completada", this.completada);
            if (this.orden) {
                p.set("orden", this.orden);
                p.set("dir", this.dir);
            }
            if (this.pagina > 1) p.set("pagina", String(this.pagina));
            if (this.porPagina !== 20) p.set("por_pagina", String(this.porPagina));
            const texto = p.toString();
            // replaceState cambia la URL sin recargar la página ni llenar el historial.
            history.replaceState(null, "", texto ? `?${texto}` : location.pathname);
        },
        sincronizarOrdenMovil() {
            const clave = Object.keys(OPCIONES_ORDEN_MOVIL).find(
                (k) => OPCIONES_ORDEN_MOVIL[k].orden === this.orden && OPCIONES_ORDEN_MOVIL[k].dir === this.dir,
            );
            this.ordenMovil = clave ?? "";
        },

        // ---------- Lo que el HTML pregunta (lectura) ----------
        get cargandoPrimeraVez() { return this.estado === "cargando" && this.tareas.length === 0; },
        get hayError() { return this.estado === "error"; },
        get hayTareas() { return this.estado !== "error" && this.tareas.length > 0; },
        get sinResultados() { return this.estado === "listo" && this.meta.total === 0; },
        get sinResultadosBusqueda() { return this.sinResultados && this.buscar.trim() !== ""; },
        get sinResultadosFiltro() { return this.sinResultados && !this.sinResultadosBusqueda && this.completada !== ""; },
        get listaVacia() { return this.sinResultados && !this.sinResultadosBusqueda && this.completada === ""; },
        get hayBusqueda() { return this.buscar !== ""; },
        get textoSinResultados() { return `No hay resultados para «${this.buscar.trim()}»`; },
        get textoFiltroVacio() {
            return this.completada === "true" ? "Aún no has completado ninguna tarea." : "No tienes tareas pendientes.";
        },
        get textoMostrando() {
            const { pagina, por_pagina: porPagina, total } = this.meta;
            if (total === 0) return "";
            const desde = (pagina - 1) * porPagina + 1;
            const hasta = Math.min(pagina * porPagina, total);
            return `Mostrando ${desde}–${hasta} de ${total}`;
        },
        get textoPagina() { return `Página ${this.meta.pagina} de ${Math.max(this.meta.total_paginas, 1)}`; },
        get sinAnterior() { return this.pagina <= 1; },
        get sinSiguiente() { return this.pagina >= this.meta.total_paginas; },

        estaFiltrando(valor) { return this.completada === valor; },
        ordenActual(columna) { return this.orden === columna ? this.dir : ""; },
        claseOrden(columna) { return this.orden === columna ? "orden-columna orden-columna--activa" : "orden-columna"; },
        ariaSort(columna) {
            if (this.orden !== columna) return "none";
            return this.dir === "asc" ? "ascending" : "descending";
        },
        prioridadTexto(tarea) { return PRIORIDADES[tarea.prioridad]; },
        prioridadClase(tarea) { return `etiqueta etiqueta--${tarea.prioridad}`; },
        tituloClase(tarea) { return tarea.completada ? "titulo-tarea titulo-tarea--completada" : "titulo-tarea"; },
        estadoTexto(tarea) { return tarea.completada ? "Completada" : "Pendiente"; },
        /** "9 dic → 12 dic", "Desde 10 dic" o "Cerrada el 8 dic" (guía §5, ADR-013). */
        textoFechas(tarea) {
            if (tarea.completada && tarea.completada_en) return `Cerrada el ${fechaCorta(tarea.completada_en)}`;
            if (!tarea.fecha_fin_estimada) return `Desde ${fechaCorta(tarea.fecha_inicio)}`;
            return `${fechaCorta(tarea.fecha_inicio)} → ${fechaCorta(tarea.fecha_fin_estimada)}`;
        },
    };
}
