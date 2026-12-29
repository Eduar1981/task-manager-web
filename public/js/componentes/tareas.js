// tareas.js — Componente Alpine de la pantalla de tareas (P-03 a P-06).
// Alpine.data("tareas", tareas): el HTML usa x-data="tareas" y solo lee
// propiedades y llama métodos de este objeto. La lógica vive aquí y no en el
// HTML (ADR-009), que además es lo que exige la versión CSP de Alpine (ADR-015).
//
// Idea clave de Alpine: el estado es REACTIVO. Cuando cambias this.tareas o
// this.estado, Alpine vuelve a pintar solo las partes del HTML que los usan.
// No hay que buscar elementos con getElementById ni armar HTML a mano.
//
// El componente se arma con cinco partes:
//   - esta (lista, menú ⋮, Más detalles, completar y eliminar)
//   - formularioTarea() en formulario-tarea.js (crear y editar)
//   - tomarTiempo() en tomar-tiempo.js (botón y modal «Tomar tiempo», iteración 11)
//   - barraPomodoro() en pomodoro.js (barra fija, «Terminar» y aviso al completar)
//   - exportarTiempos() en exportar-tiempos.js (botón y modal «Exportar tiempos», paso 4)

import { cambiarCompletada, eliminarTarea, listarTareas } from "../api.js";
import { fechaCorta, fechaLarga } from "../utilidades/fechas.js";
import { formularioTarea } from "./formulario-tarea.js";
import { tomarTiempo } from "./tomar-tiempo.js";
import { barraPomodoro } from "./pomodoro.js";
import { exportarTiempos } from "./exportar-tiempos.js";
import { textoDuracion } from "../utilidades/pomodoro.js";
import { combinar } from "../utilidades/combinar.js";
import { guardarPantalla } from "../utilidades/volver.js";

const PRIORIDADES = { alta: "Alta", media: "Media", baja: "Baja" };
const POR_PAGINA_VALIDOS = [10, 20, 50];
/** RN-11: "Se guardaron los 12 min de su pomodoro." */
const textoMinutosGuardados = (sesion) => `Se guardaron los ${textoDuracion(sesion.duracion_segundos)} de su pomodoro.`;
const ORDENES_VALIDOS = ["titulo", "prioridad", "fecha_fin_estimada"];
// "Ordenar por" en móvil: cada opción equivale a un orden + dirección de la API.
const OPCIONES_ORDEN_MOVIL = {
    "": { orden: "", dir: "asc" },
    titulo: { orden: "titulo", dir: "asc" },
    prioridad: { orden: "prioridad", dir: "desc" },
    fecha: { orden: "fecha_fin_estimada", dir: "asc" },
};

// combinar() une las dos partes conservando sus getters (ver utilidades/combinar.js).
export function tareas() {
    return combinar(lista(), formularioTarea(), tomarTiempo(), barraPomodoro(), exportarTiempos());
}

function lista() {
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
        menuAbierto: null, // id de la tarea con el menú ⋮ abierto
        tareaSeleccionada: null, // la de "Más detalles" o la que se va a eliminar
        eliminando: false,
        procesando: {}, // { [id]: true } mientras se completa o reabre una tarea
        vistaTabla: false, // true desde 1024 px (mismo punto de quiebre que el CSS, PA-03)
        focoAlCerrar: null, // elemento que recibe el foco cuando se cierra un modal (guía §8)

        // Alpine llama a init() solo, al arrancar el componente.
        init() {
            // Tarjetas o tabla según el ancho; si cambia (girar la tableta, achicar la ventana), se redibuja.
            const escritorio = window.matchMedia("(min-width: 1024px)");
            this.vistaTabla = escritorio.matches;
            escritorio.addEventListener("change", (evento) => { this.vistaTabla = evento.matches; });
            this.leerUrl();
            this.cargar();
            this.iniciarPie(); // alto del pie fijo (barra del pomodoro + «Nueva tarea»)
            // Un clic en cualquier parte cierra el menú ⋮ (el menú detiene sus propios clics).
            document.addEventListener("click", () => this.cerrarMenu());
            document.addEventListener("keydown", (evento) => {
                if (evento.key === "Escape") this.cerrarMenu();
            });
            // Volvió el internet (P-08 "Reintentaremos al volver"): se recarga la lista sola.
            window.addEventListener("online", () => this.cargar());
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

        // ---------- Buscar, filtrar, ordenar, paginar ----------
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

        // ---------- Menú ⋮ ----------
        alternarMenu(tarea) {
            this.menuAbierto = this.menuAbierto === tarea.id ? null : tarea.id;
        },
        cerrarMenu() {
            this.menuAbierto = null;
        },
        menuEstaAbierto(tarea) { return this.menuAbierto === tarea.id; },
        /**
         * El contenedor del menú usa @click.stop="ignorarClic": el modificador .stop
         * evita que el clic llegue a la fila (que abriría "Más detalles") y al
         * documento (que cerraría el menú). La versión CSP de Alpine no acepta una
         * expresión vacía, por eso hay un método que no hace nada.
         */
        ignorarClic() {},

        // ---------- Foco al cerrar un modal (teclado, guía §8) ----------
        // El navegador devuelve el foco al elemento que abrió el <dialog>. Si fue una
        // opción del menú ⋮, ese menú ya se cerró y el foco se perdería en <body>:
        // quien usa teclado tendría que empezar desde arriba. Por eso recordamos el
        // botón ⋮ (o el botón que abrió el modal) y lo enfocamos al cerrar.
        recordarFoco() {
            const activo = document.activeElement;
            if (!activo || activo.closest("dialog")) return; // de un modal a otro: se conserva el origen
            const menu = activo.closest(".menu");
            this.focoAlCerrar = menu ? menu.querySelector(".boton--icono") : activo;
        },
        devolverFoco() {
            // Si se cerró un modal para abrir otro (detalle → editar), no se mueve el foco.
            if ([...document.querySelectorAll("dialog")].some((d) => d.open)) return;
            const destino = this.focoAlCerrar;
            this.focoAlCerrar = null;
            const sigueVisible = destino && destino.isConnected && destino.offsetParent !== null;
            const respaldo = [...document.querySelectorAll(".encabezado-pagina .boton--primario, .barra-accion .boton")]
                .find((b) => b.offsetParent !== null); // "Nueva tarea" visible (escritorio o móvil)
            (sigueVisible ? destino : respaldo)?.focus();
        },

        // ---------- Más detalles (P-06) ----------
        verDetalle(tarea) {
            this.recordarFoco();
            this.cerrarMenu();
            this.tareaSeleccionada = tarea;
            this.$refs.dialogoDetalle.showModal();
        },
        cerrarDialogo(nombre) {
            const dialogo = this.$refs[nombre];
            if (dialogo?.open) dialogo.close(); // el navegador devuelve el foco al botón que lo abrió
        },
        cerrarDetalle() { this.cerrarDialogo("dialogoDetalle"); },
        editarSeleccionada() { this.abrirEditar(this.tareaSeleccionada); },

        // ---------- Completar / reabrir (RF-15) ----------
        async alternarCompletada(tarea) {
            if (this.procesando[tarea.id]) return; // evita doble clic
            this.procesando = { ...this.procesando, [tarea.id]: true };
            try {
                const respuesta = await cambiarCompletada(tarea.id, !tarea.completada);
                const terminado = respuesta.meta?.pomodoro_terminado;
                if (terminado) {
                    // RN-11: completar la tarea terminó su pomodoro en la misma operación.
                    this.$store.pomodoro.alTerminarPorTarea();
                    this.$store.avisos.exito(`«${tarea.titulo}» completada. ${textoMinutosGuardados(terminado)}`);
                } else {
                    this.$store.avisos.exito(respuesta.mensaje); // "Tarea completada." / "Tarea marcada como pendiente."
                }
                await this.cargar(); // el orden cambia: las completadas van al final (RF-18)
            } catch (error) {
                this.$store.avisos.error(error.status === 404 ? "Esa tarea ya no existe." : error.message);
                if (error.status === 404) this.cargar();
            } finally {
                const { [tarea.id]: _quitado, ...resto } = this.procesando;
                this.procesando = resto;
            }
        },
        estaProcesando(tarea) { return Boolean(this.procesando[tarea.id]); },

        // ---------- Eliminar (RF-16, con confirmación) ----------
        pedirEliminar(tarea) {
            this.recordarFoco();
            this.cerrarMenu();
            this.cerrarDialogo("dialogoDetalle");
            this.tareaSeleccionada = tarea;
            this.$refs.dialogoEliminar.showModal(); // el foco queda en "Cancelar" (autofocus)
        },
        eliminarSeleccionada() { this.pedirEliminar(this.tareaSeleccionada); },
        cancelarEliminar() { this.cerrarDialogo("dialogoEliminar"); },
        async confirmarEliminar() {
            const tarea = this.tareaSeleccionada;
            this.eliminando = true;
            try {
                const respuesta = await eliminarTarea(tarea.id);
                this.focoAlCerrar = null; // su fila desaparece: el foco irá a "Nueva tarea"
                this.cerrarDialogo("dialogoEliminar");
                const terminado = respuesta.meta?.pomodoro_terminado;
                if (terminado) this.$store.pomodoro.alTerminarPorTarea(); // RN-11
                this.$store.avisos.exito(terminado
                    ? `«${tarea.titulo}» eliminada. ${textoMinutosGuardados(terminado)}`
                    : `«${tarea.titulo}» eliminada.`);
            } catch (error) {
                this.cerrarDialogo("dialogoEliminar");
                this.$store.avisos.error(error.status === 404 ? "Esa tarea ya no existe." : error.message);
            } finally {
                this.eliminando = false;
                this.cargar();
            }
        },
        get textoEliminando() { return this.eliminando ? "Eliminando…" : "Sí, eliminar"; },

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
            guardarPantalla(sessionStorage, this.$store.sesion.id, location); // ADR-024: volver aquí
        },
        sincronizarOrdenMovil() {
            const clave = Object.keys(OPCIONES_ORDEN_MOVIL).find(
                (k) => OPCIONES_ORDEN_MOVIL[k].orden === this.orden && OPCIONES_ORDEN_MOVIL[k].dir === this.dir,
            );
            this.ordenMovil = clave ?? "";
        },

        // ---------- Lo que el HTML pregunta (lectura) ----------
        get cargandoPrimeraVez() { return this.estado === "cargando" && this.tareas.length === 0; },
        get muestraTarjetas() { return !this.vistaTabla; },
        get muestraTabla() { return this.vistaTabla; },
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
        textoCasilla(tarea) {
            return tarea.completada ? `Marcar «${tarea.titulo}» como pendiente` : `Marcar «${tarea.titulo}» como completada`;
        },
        textoOpciones(tarea) { return `Opciones de «${tarea.titulo}»`; },
        /** "9 dic → 12 dic", "Desde 10 dic" o "Cerrada el 8 dic" (guía §5, ADR-013). */
        textoFechas(tarea) {
            if (tarea.completada && tarea.completada_en) return `Cerrada el ${fechaCorta(tarea.completada_en)}`;
            if (!tarea.fecha_fin_estimada) return `Desde ${fechaCorta(tarea.fecha_inicio)}`;
            return `${fechaCorta(tarea.fecha_inicio)} → ${fechaCorta(tarea.fecha_fin_estimada)}`;
        },

        // ---------- Datos de "Más detalles" y de la confirmación ----------
        get hayTareaSeleccionada() { return this.tareaSeleccionada !== null; },
        get detalle() {
            const t = this.tareaSeleccionada;
            if (!t) return {};
            return {
                titulo: t.titulo,
                descripcion: t.descripcion ?? "Sin descripción",
                prioridad: PRIORIDADES[t.prioridad],
                estado: t.completada ? "Completada" : t.vencida ? "Pendiente · Vencida" : "Pendiente",
                inicio: fechaLarga(t.fecha_inicio),
                fin: t.fecha_fin_estimada ? fechaLarga(t.fecha_fin_estimada) : "Sin fecha fin",
                cierre: t.completada_en ? fechaLarga(t.completada_en) : "Aún pendiente",
                creada: fechaLarga(t.creado_en),
            };
        },
        get preguntaEliminar() {
            return this.tareaSeleccionada ? `¿Seguro que quieres eliminar «${this.tareaSeleccionada.titulo}»?` : "";
        },
    };
}
