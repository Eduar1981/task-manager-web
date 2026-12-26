// modales.js — Comportamiento común de TODOS los <dialog> de la app (guía §5 «Modal», RF-38).
// Se instala una sola vez desde main.js; cada modal solo DECLARA en su HTML cómo se cierra:
//
//   data-cierre-fuera="cerrar"      Más detalles, confirmaciones y avisos: el clic por fuera
//                                   cierra. En una confirmación equivale a «Cancelar»: close()
//                                   no ejecuta la acción, solo dispara el evento "close".
//   data-cierre-fuera="formulario"  Cierra solo si NO hay cambios. El componente marca
//                                   :data-con-cambios="true" cuando hay algo escrito.
//   (sin el atributo)               El clic por fuera no hace nada.
//
// Delegación de eventos: en vez de poner un escuchador en cada modal, uno solo en el
// document atiende a todos (los que existen y los que se agreguen después).
//
// ¿Por qué pointerdown Y click? Un clic «por fuera» debe EMPEZAR y TERMINAR fuera del
// rectángulo del modal. Si alguien selecciona texto dentro y suelta el ratón afuera, el
// navegador dispara un click en el <dialog>, pero el pointerdown fue adentro: no se cierra.
// El clic en el fondo oscuro (::backdrop) llega con target = el propio <dialog>; por eso se
// compara la posición con su rectángulo (su relleno interior también tiene target <dialog>).
// Un "click" del teclado (Enter o Espacio sobre un botón) no trae pointerdown: nunca cierra.
//
// Al cerrar, el foco vuelve al botón que abrió el modal: eso lo hace el evento "close" de
// cada modal (devolverFoco en tareas.js), igual que con ✕, «Cancelar» y Esc.

/** ¿El punto (x, y) queda fuera del rectángulo visible del modal? */
function estaFuera(dialogo, x, y) {
    const r = dialogo.getBoundingClientRect();
    return x < r.left || x > r.right || y < r.top || y > r.bottom;
}

/** El modal abierto sobre el que cayó el evento (el fondo oscuro también cuenta), o null. */
function modalDelEvento(evento) {
    const dialogo = evento.target;
    return dialogo?.tagName === "DIALOG" && dialogo.open ? dialogo : null;
}

/** ¿Este modal se puede cerrar con un clic por fuera en este momento? */
export function sePuedeCerrarPorFuera(dialogo) {
    const modo = dialogo.dataset.cierreFuera;
    if (modo === "cerrar") return true;
    if (modo === "formulario") return dialogo.dataset.conCambios !== "true"; // con cambios no: se perdería lo escrito
    return false;
}

let inicioFuera = null; // el modal donde empezó el clic, si empezó fuera de su rectángulo

/** pointerdown. Exportada para las pruebas (tests/frontend-pomodoro.test.js). */
export function alPresionar(evento) {
    const dialogo = modalDelEvento(evento);
    // Solo el botón principal del ratón, el dedo o el lápiz (el botón derecho no cierra).
    inicioFuera = dialogo && evento.button === 0 && estaFuera(dialogo, evento.clientX, evento.clientY) ? dialogo : null;
}

/** click. Exportada para las pruebas. */
export function alSoltar(evento) {
    const empezo = inicioFuera;
    inicioFuera = null;
    const dialogo = modalDelEvento(evento);
    if (!dialogo || dialogo !== empezo) return;
    if (!estaFuera(dialogo, evento.clientX, evento.clientY)) return;
    if (sePuedeCerrarPorFuera(dialogo)) dialogo.close();
}

/**
 * Alto VISIBLE de la pantalla en --alto-visible (SDD §2.4): se achica cuando se abre el
 * teclado del celular, así la hoja inferior del modal deja sus botones encima del teclado.
 * Sin visualViewport, el CSS usa 100dvh. Se escribe con style.setProperty (CSSOM), que la
 * CSP permite; lo que prohíbe es el atributo style="" escrito en el HTML.
 */
function seguirAltoVisible() {
    const vista = window.visualViewport;
    if (!vista) return;
    const raiz = document.documentElement.style;
    const escribir = () => {
        raiz.setProperty("--alto-visible", `${Math.round(vista.height)}px`);
        // Lo que el teclado tapa por debajo: en muchos celulares el teclado cubre la página
        // sin achicarla. La hoja inferior sube ese hueco para que su pie quede encima.
        const hueco = Math.max(0, window.innerHeight - vista.height - vista.offsetTop);
        raiz.setProperty("--hueco-teclado", `${Math.round(hueco)}px`);
    };
    vista.addEventListener("resize", escribir);
    vista.addEventListener("scroll", escribir);
    escribir();
}

/**
 * Dentro del cuerpo que se desplaza, el campo que recibe el foco se mueve lo justo para
 * quedar a la vista (encima del pie con los botones y del teclado, WCAG 2.4.11).
 */
function alEnfocar(evento) {
    const campo = evento.target;
    if (!(campo instanceof HTMLElement) || !campo.closest(".dialogo__cuerpo")) return;
    // Después de que el teclado termine de abrirse (el alto visible cambia unos ms después).
    setTimeout(() => campo.scrollIntoView({ block: "nearest" }), 300);
}

/** Se llama una sola vez, desde main.js. */
export function instalarModales() {
    // Fase de captura (true): llega aunque un componente detenga el clic con .stop.
    document.addEventListener("pointerdown", alPresionar, true);
    document.addEventListener("click", alSoltar, true);
    document.addEventListener("focusin", alEnfocar);
    seguirAltoVisible();
}
