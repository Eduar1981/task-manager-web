// formulario-tarea.js — Modal para crear y editar tareas (P-05, RF-10, RF-14, RF-20 a RF-24).
// Es una PARTE del componente "tareas" (se une en tareas.js con combinar()).
//
// Reglas del estándar UI/UX §3:
//   - Los límites son LOS MISMOS del validador del servidor (150, 1000, fechas).
//   - Validación en tiempo real con mensajes que dicen cómo corregir.
//   - Un error NUNCA borra lo escrito (ni del navegador ni del servidor).
//   - Borrador automático al crear: si se recarga la página, se recupera.
// La validación del navegador es para ayudar; la que protege es la del servidor.

import { crearTarea, editarTarea } from "../api.js";
import { esFechaValida, hoyColombia } from "../utilidades/fechas.js";

export const LIMITES = { titulo: 150, descripcion: 1000 };
// Estándar §3.4: un borrador por formulario Y por usuario (etapa 7). El id sale de
// Alpine.store("sesion"), que llena sesion.js con /auth/me.
const PREFIJO_BORRADOR = "tareas:borrador:crear:";
const BORRADOR_DIAS = 7;
const CAMPOS = ["titulo", "descripcion", "prioridad", "fecha_inicio", "fecha_fin_estimada"];

const formularioVacio = () => ({
    titulo: "",
    descripcion: "",
    prioridad: "media", // RF-22: por defecto media
    fecha_inicio: hoyColombia(), // ADR-013: el formulario trae la fecha de hoy
    fecha_fin_estimada: "",
});

/** Mismas reglas que src/validators/tarea.validator.js. Devuelve { campo: mensaje }. */
function validar(f) {
    const errores = {};
    if (f.titulo.trim() === "") errores.titulo = "El título es obligatorio.";
    else if (f.titulo.trim().length > LIMITES.titulo) errores.titulo = `El título admite máximo ${LIMITES.titulo} caracteres.`;
    if (f.descripcion.trim().length > LIMITES.descripcion) {
        errores.descripcion = `La descripción admite máximo ${LIMITES.descripcion} caracteres.`;
    }
    if (f.fecha_inicio === "") errores.fecha_inicio = "La fecha de inicio es obligatoria.";
    else if (!esFechaValida(f.fecha_inicio)) errores.fecha_inicio = "Escribe una fecha real, por ejemplo 2026-12-31.";
    if (f.fecha_fin_estimada !== "") {
        if (!esFechaValida(f.fecha_fin_estimada)) errores.fecha_fin_estimada = "Escribe una fecha real, por ejemplo 2026-12-31.";
        else if (!errores.fecha_inicio && f.fecha_fin_estimada < f.fecha_inicio) {
            errores.fecha_fin_estimada = "No puede ser anterior a la fecha de inicio.";
        }
    }
    return errores;
}

/** Lo que se envía a la API: textos sin espacios en los extremos y "" → null. */
function aDatosApi(f) {
    return {
        titulo: f.titulo.trim(),
        descripcion: f.descripcion.trim() === "" ? null : f.descripcion.trim(),
        prioridad: f.prioridad,
        fecha_inicio: f.fecha_inicio,
        fecha_fin_estimada: f.fecha_fin_estimada === "" ? null : f.fecha_fin_estimada,
    };
}

export function formularioTarea() {
    return {
        formulario: formularioVacio(),
        modoFormulario: "crear", // "crear" | "editar"
        tareaEditada: null, // la tarea que se edita (para su id y su título)
        tocados: {}, // campos que el usuario ya visitó: solo ahí se muestran errores
        erroresServidor: {}, // errores por campo que devolvió la API (400)
        mensajeFormulario: "", // error general (ej. sin conexión)
        guardando: false,
        borradorRecuperado: false,
        temporizadorBorrador: null,
        valoresAlAbrir: null, // copia de lo que tenía el formulario al abrirse (cierre por fuera, RF-38)

        // ---------- Abrir y cerrar ----------
        abrirCrear() {
            this.recordarFoco();
            this.prepararFormulario("crear", null, formularioVacio());
            const borrador = this.leerBorrador();
            if (borrador) {
                this.formulario = borrador;
                this.valoresAlAbrir = { ...borrador }; // el borrador ya está guardado: cerrar no lo pierde
                this.borradorRecuperado = true;
                // Lo recuperado cuenta como "tocado": si algo no es válido, el error se ve
                // de una vez (si no, el botón quedaría deshabilitado sin decir por qué).
                CAMPOS.forEach((campo) => {
                    if (String(borrador[campo] ?? "").trim() !== "") this.tocados[campo] = true;
                });
            }
            this.$refs.dialogoFormulario.showModal(); // <dialog>: el navegador encierra el foco y Esc lo cierra
        },
        abrirEditar(tarea) {
            this.recordarFoco();
            this.cerrarMenu();
            this.cerrarDialogo("dialogoDetalle");
            this.prepararFormulario("editar", tarea, {
                titulo: tarea.titulo,
                descripcion: tarea.descripcion ?? "",
                prioridad: tarea.prioridad,
                fecha_inicio: tarea.fecha_inicio,
                fecha_fin_estimada: tarea.fecha_fin_estimada ?? "",
            });
            this.$refs.dialogoFormulario.showModal(); // <dialog>: el navegador encierra el foco y Esc lo cierra
        },
        prepararFormulario(modo, tarea, valores) {
            this.modoFormulario = modo;
            this.tareaEditada = tarea;
            this.formulario = valores;
            this.valoresAlAbrir = { ...valores };
            this.tocados = {};
            this.erroresServidor = {};
            this.mensajeFormulario = "";
            this.guardando = false;
            this.borradorRecuperado = false;
        },
        cerrarFormulario() {
            this.cerrarDialogo("dialogoFormulario");
        },


        // ---------- Mientras se escribe ----------
        /** @input en cada campo: el error del servidor de ese campo ya no aplica. */
        alEscribirCampo(campo) {
            this.tocados[campo] = true;
            delete this.erroresServidor[campo];
            this.erroresServidor = { ...this.erroresServidor };
            this.guardarBorrador();
        },
        alSalirCampo(campo) {
            this.tocados[campo] = true;
        },
        errorDe(campo) {
            if (this.erroresServidor[campo]) return this.erroresServidor[campo];
            return this.tocados[campo] ? (validar(this.formulario)[campo] ?? "") : "";
        },
        tieneError(campo) { return this.errorDe(campo) !== ""; },
        get formularioConErrores() { return Object.keys(validar(this.formulario)).length > 0; },
        get contadorTitulo() { return `${this.formulario.titulo.length}/${LIMITES.titulo}`; },
        get contadorDescripcion() { return `${this.formulario.descripcion.length}/${LIMITES.descripcion}`; },
        get tituloFormulario() { return this.modoFormulario === "crear" ? "Nueva tarea" : "Editar tarea"; },
        get textoGuardar() {
            if (this.guardando) return "Guardando…";
            return this.modoFormulario === "crear" ? "Crear tarea" : "Guardar cambios";
        },
        /** Para modales.js (RF-38): con algo cambiado, el clic por fuera no cierra. */
        get formularioConCambios() {
            const inicial = this.valoresAlAbrir;
            const cambio = !inicial || CAMPOS.some((campo) => String(this.formulario[campo] ?? "") !== String(inicial[campo] ?? ""));
            return cambio || this.guardando ? "true" : "false";
        },
        get guardarDeshabilitado() { return this.guardando || this.formularioConErrores; },
        get hayMensajeFormulario() { return this.mensajeFormulario !== ""; },

        // ---------- Guardar ----------
        async guardarFormulario() {
            // Si hay errores, se muestran todos y el foco va al primero (estándar §3.7).
            const errores = validar(this.formulario);
            if (Object.keys(errores).length > 0) {
                CAMPOS.forEach((campo) => { this.tocados[campo] = true; });
                this.enfocarPrimerError(errores);
                return;
            }
            this.guardando = true;
            this.mensajeFormulario = "";
            try {
                const datos = aDatosApi(this.formulario);
                const respuesta = this.modoFormulario === "crear"
                    ? await crearTarea(datos)
                    : await editarTarea(this.tareaEditada.id, datos);
                if (this.modoFormulario === "crear") this.borrarBorrador();
                this.cerrarFormulario();
                this.$store.avisos.exito(
                    this.modoFormulario === "crear" ? `«${respuesta.datos.titulo}» creada.` : "Cambios guardados.",
                );
                this.cargar(); // la lista se actualiza sin recargar, con la misma página y filtros
            } catch (error) {
                if (error.status === 404) {
                    // La tarea ya no existe (la eliminaron en otra pestaña).
                    this.cerrarFormulario();
                    this.$store.avisos.error("Esa tarea ya no existe.");
                    this.cargar();
                    return;
                }
                // 400: errores por campo junto a cada campo; lo escrito se conserva.
                this.erroresServidor = error.errores ?? {};
                this.mensajeFormulario = error.message;
                this.enfocarPrimerError(this.erroresServidor);
            } finally {
                this.guardando = false;
            }
        },
        enfocarPrimerError(errores) {
            const primero = CAMPOS.find((campo) => errores[campo]);
            if (primero) this.$nextTick(() => document.getElementById(`campo-${primero}`)?.focus());
        },

        // ---------- Borrador automático (estándar §3.4), solo al crear ----------
        get claveBorrador() { return PREFIJO_BORRADOR + (this.$store.sesion?.id || "sin-sesion"); },
        guardarBorrador() {
            if (this.modoFormulario !== "crear") return;
            clearTimeout(this.temporizadorBorrador);
            this.temporizadorBorrador = setTimeout(() => {
                localStorage.setItem(this.claveBorrador, JSON.stringify({ datos: this.formulario, guardado: Date.now() }));
            }, 500);
        },
        leerBorrador() {
            try {
                const guardado = JSON.parse(localStorage.getItem(this.claveBorrador));
                if (!guardado) return null;
                const vencido = Date.now() - guardado.guardado > BORRADOR_DIAS * 24 * 60 * 60 * 1000;
                if (vencido) {
                    this.borrarBorrador();
                    return null;
                }
                return { ...formularioVacio(), ...guardado.datos };
            } catch {
                return null; // borrador dañado: se ignora
            }
        },
        borrarBorrador() {
            clearTimeout(this.temporizadorBorrador);
            localStorage.removeItem(this.claveBorrador);
        },
        descartarBorrador() {
            this.borrarBorrador();
            this.prepararFormulario("crear", null, formularioVacio());
            document.getElementById("campo-titulo")?.focus();
        },
    };
}
