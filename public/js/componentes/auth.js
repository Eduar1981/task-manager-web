// auth.js — Pantallas de inicio de sesión (P-01) y registro (P-02), etapa 7.
//
// Reglas del estándar UI/UX §3:
//   - Mismos límites que el validador del servidor (src/validators/auth.validator.js).
//   - Validación en tiempo real con mensajes que dicen cómo corregir.
//   - Un error nunca borra lo escrito. Las contraseñas nunca se guardan en un borrador.
// La validación del navegador ayuda; la que protege es la del servidor.

import { configuracionPublica, crearDemo, iniciarSesion, registrarse } from "../api.js";
import { combinar } from "../utilidades/combinar.js";
import { ayudaDemo } from "../utilidades/demo.js";
import { destinoTrasLogin } from "../utilidades/volver.js";

export const LIMITES_CUENTA = { nombre: { min: 2, max: 100 }, correo: 150, password: { min: 8, max: 72 } };
const PATRON_NOMBRE = /^\p{L}+( \p{L}+)*$/u; // letras (con tildes y ñ) separadas por un espacio
const PATRON_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const bytes = (texto) => new TextEncoder().encode(texto).length; // bcrypt cuenta bytes: "ñ" ocupa 2

/** Mensaje que la app muestra una vez al llegar a la lista (ej. "Cuenta creada…"). */
export const CLAVE_AVISO = "tareas:aviso";
/** Marca "acaba de iniciar sesión": la lista saluda según la hora (sesion.js). */
export const CLAVE_SALUDO = "tareas:saludar";

/** Mismas reglas que validarRegistro del servidor. Devuelve { campo: mensaje }. */
function validarRegistro(f) {
    const errores = {};
    const nombre = f.nombre.trim().replace(/\s+/g, " ");
    const { min, max } = LIMITES_CUENTA.nombre;
    if (nombre === "") errores.nombre = "Escribe tu nombre.";
    else if (nombre.length < min) errores.nombre = `Escribe mínimo ${min} letras.`;
    else if (nombre.length > max) errores.nombre = `El nombre admite máximo ${max} caracteres.`;
    else if (!PATRON_NOMBRE.test(nombre)) errores.nombre = "Usa solo letras y espacios, por ejemplo Ana María.";

    const correo = f.correo.trim();
    if (correo === "") errores.correo = "Escribe tu correo.";
    else if (!PATRON_CORREO.test(correo)) errores.correo = "Escribe un correo válido, por ejemplo nombre@dominio.com.";

    const p = LIMITES_CUENTA.password;
    if (f.password === "") errores.password = `Escribe una contraseña de mínimo ${p.min} caracteres.`;
    else if (f.password.length < p.min) {
        const faltan = p.min - f.password.length;
        errores.password = `Te ${faltan === 1 ? "falta 1 carácter" : `faltan ${faltan} caracteres`}: usa mínimo ${p.min}.`;
    } else if (bytes(f.password) > p.max) {
        errores.password = `Usa máximo ${p.max} caracteres (las letras con tilde o ñ cuentan doble).`;
    }
    return errores;
}

/** Solo que vengan los dos campos: en el login no se dan pistas sobre la contraseña (RF-05). */
function validarLogin(f) {
    const errores = {};
    if (f.correo.trim() === "") errores.correo = "Escribe tu correo.";
    if (f.password === "") errores.password = "Escribe tu contraseña.";
    return errores;
}

/**
 * Comportamiento común de los dos formularios: campos tocados, errores del navegador
 * y del servidor, mensaje general y envío. Cada pantalla pone sus campos y su envío.
 */
function formularioCuenta({ campos, validar, enviar }) {
    return {
        formulario: Object.fromEntries(campos.map((c) => [c, ""])),
        tocados: {},
        erroresServidor: {},
        mensaje: "",
        enviando: false,
        passwordVisible: false, // RF-37: el ojo cambia el type del campo entre password y text

        // ---------- Ojo de la contraseña (RF-37, guía §5 «Campo de contraseña») ----------
        get tipoPassword() { return this.passwordVisible ? "text" : "password"; },
        // Sin aria-pressed: el nombre ya dice lo que hará el botón (guía 1.12).
        get textoOjo() { return this.passwordVisible ? "Ocultar contraseña" : "Mostrar contraseña"; },
        alternarPassword() {
            // Cambiar el type no borra el valor; el cursor se guarda y se repone por si el
            // navegador lo mueve al final. El foco sigue en el botón (no se toca).
            const campo = document.getElementById("campo-password");
            const inicio = campo?.selectionStart ?? null;
            const fin = campo?.selectionEnd ?? null;
            this.passwordVisible = !this.passwordVisible;
            this.$nextTick(() => {
                if (campo && inicio !== null) {
                    try { campo.setSelectionRange(inicio, fin); } catch { /* algunos tipos no lo admiten */ }
                }
            });
        },

        alEscribir(campo) {
            this.tocados[campo] = true;
            delete this.erroresServidor[campo];
            this.erroresServidor = { ...this.erroresServidor };
        },
        alSalir(campo) {
            this.tocados[campo] = true;
        },
        errorDe(campo) {
            if (this.erroresServidor[campo]) return this.erroresServidor[campo];
            return this.tocados[campo] ? (validar(this.formulario)[campo] ?? "") : "";
        },
        tieneError(campo) { return this.errorDe(campo) !== ""; },
        get hayMensaje() { return this.mensaje !== ""; },
        get conErrores() { return Object.keys(validar(this.formulario)).length > 0; },

        async enviar() {
            this.passwordVisible = false; // RF-37: al enviar, la contraseña vuelve a ocultarse
            const errores = validar(this.formulario);
            if (Object.keys(errores).length > 0) {
                campos.forEach((c) => { this.tocados[c] = true; });
                this.enfocar(campos.find((c) => errores[c]));
                return;
            }
            this.enviando = true;
            this.mensaje = "";
            try {
                await enviar.call(this, this.formulario);
                // Éxito: el navegador cambia de página; "enviando" sigue en true para evitar un doble envío.
            } catch (error) {
                this.enviando = false;
                this.erroresServidor = error.errores ?? {};
                // Con errores por campo se ven junto a cada campo; el mensaje general sobra.
                this.mensaje = Object.keys(this.erroresServidor).length > 0 ? "" : error.message;
                this.enfocar(campos.find((c) => this.erroresServidor[c]) ?? campos[0]);
            }
        },
        enfocar(campo) {
            if (campo) this.$nextTick(() => document.getElementById(`campo-${campo}`)?.focus());
        },
    };
}

/**
 * ¿El registro está abierto? (RF-53, ADR-023). Empieza en "cargando": ni el enlace
 * «Regístrate» ni el formulario de registro aparecen hasta saberlo, para que no se vean
 * un instante y luego desaparezcan. Si la consulta falla (sin red), se muestra como
 * abierto: el servidor responde 403 de todas formas y el formulario muestra su mensaje.
 *
 * Demo (iteración 9, paso 5): la misma consulta dice si se muestra «Probar la demo» y cuánto
 * dura. Si falla, el botón no aparece: es una opción extra, no la acción principal.
 */
function estadoRegistro({ campoInicial = null } = {}) {
    return {
        registro: "cargando", // "cargando" | "abierto" | "cerrado"
        demoActiva: false,
        demoSegundos: null,
        async init() {
            try {
                const { datos } = await configuracionPublica();
                this.registro = datos.registro_abierto ? "abierto" : "cerrado";
                this.demoActiva = datos.demo_activa === true;
                this.demoSegundos = datos.demo_duracion_segundos ?? null;
            } catch {
                this.registro = "abierto";
            }
            // El autofocus del HTML no sirve en un formulario que estaba oculto: se pone aquí.
            // Se espera un cuadro (requestAnimationFrame) después del $nextTick: hasta que x-show
            // no muestra el formulario, el campo está oculto y el navegador no le da el foco.
            if (this.registroAbierto && campoInicial) {
                this.$nextTick(() => requestAnimationFrame(() => document.getElementById(`campo-${campoInicial}`)?.focus()));
            }
        },
        get registroAbierto() { return this.registro === "abierto"; },
        get registroCerrado() { return this.registro === "cerrado"; },
    };
}

/**
 * «Probar la demo» (RF-55, guía §5): botón secundario, solo con la demo encendida. Al pulsarlo
 * se deshabilita y dice «Creando tu demo…»; si el servidor responde 409, 429 o 503 (o no hay
 * red), el mensaje sale ahí mismo, debajo del botón, y el botón vuelve a estar disponible.
 */
function botonDemo() {
    return {
        creandoDemo: false,
        mensajeDemo: "",
        get textoBotonDemo() { return this.creandoDemo ? "Creando tu demo…" : "Probar la demo"; },
        get ayudaBotonDemo() { return ayudaDemo(this.demoSegundos); },
        get hayMensajeDemo() { return this.mensajeDemo !== ""; },
        async probarDemo() {
            if (this.creandoDemo) return;
            this.creandoDemo = true;
            this.mensajeDemo = "";
            try {
                await crearDemo();
                // 201 (demo nueva) o 200 (ya estaba en su demo): a la lista, con el saludo
                // «Hola, Visitante…». «creandoDemo» sigue en true: evita un segundo clic.
                sessionStorage.setItem(CLAVE_SALUDO, "1");
                window.location.assign("/");
            } catch (error) {
                this.creandoDemo = false;
                this.mensajeDemo = error.message;
            }
        },
    };
}

/** P-01 — Inicio de sesión (RF-04, RF-05). */
export function login() {
    return combinar(formularioCuenta({
            campos: ["correo", "password"],
            validar: validarLogin,
            async enviar({ correo, password }) {
                const { datos } = await iniciarSesion(correo, password);
                // El saludo se arma en la lista con el nombre de la sesión (/auth/me) y la hora.
                sessionStorage.setItem(CLAVE_SALUDO, "1");
                // ADR-024: si la sesión había vencido, vuelve a la misma pantalla (búsqueda,
                // filtros y página). El pomodoro y el descanso siguen solos en su tiempo.
                window.location.assign(destinoTrasLogin(sessionStorage, datos?.id));
            },
    }), estadoRegistro(), botonDemo(), {
        get textoBoton() { return this.enviando ? "Entrando…" : "Iniciar sesión"; },
    });
}

/** P-02 — Registro (RF-01 a RF-03). Al crear la cuenta, inicia sesión sola. */
export function registro() {
    return combinar(formularioCuenta({
            campos: ["nombre", "correo", "password"],
            validar: validarRegistro,
            async enviar({ nombre, correo, password }) {
                const creada = await registrarse({ nombre, correo, password });
                try {
                    await iniciarSesion(correo, password);
                } catch {
                    // La cuenta sí se creó; si el login automático falla (ej. sin red), que entre a mano.
                    window.location.assign("/login.html");
                    return;
                }
                sessionStorage.setItem(CLAVE_AVISO, `Cuenta creada. Bienvenido, ${creada.datos.nombre}.`);
                window.location.assign("/");
            },
    }), estadoRegistro({ campoInicial: "nombre" }), botonDemo(), {
        get textoBoton() { return this.enviando ? "Creando cuenta…" : "Crear cuenta"; },
        // Registro cerrado con la demo encendida (paso 5): «Probar la demo» en lugar del formulario,
        // y el panel de escritorio deja de decir «Crea tu cuenta y empieza hoy».
        get demoEnRegistro() { return this.registroCerrado && this.demoActiva; },
        get panelNormal() { return !this.demoEnRegistro; },
        // Deshabilitado solo con un error a la vista: con el formulario vacío el botón se puede
        // pulsar y entonces se marcan los campos que faltan (un botón gris sin motivo confunde).
        get botonDeshabilitado() { return this.enviando || ["nombre", "correo", "password"].some((c) => this.tieneError(c)); },
        get contadorNombre() { return `${this.formulario.nombre.length}/${LIMITES_CUENTA.nombre.max}`; },
    });
}
