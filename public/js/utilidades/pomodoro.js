// pomodoro.js (utilidades) — Cálculos del pomodoro SIN tocar la página (iteración 11).
// Son funciones puras: reciben datos y devuelven datos. Por eso se prueban con node:test
// (tests/frontend-pomodoro.test.js) sin abrir un navegador.
//
// Regla del temporizador (RNF-22, ADR-019, SDD §2.4): el navegador NUNCA resta segundos.
// Siempre calcula   restante = fin_planeado − (Date.now() + desfase)
// donde desfase = (hora del servidor) − (hora de este equipo). Si el reloj del celular va
// 3 minutos adelantado, el desfase lo corrige; si la pestaña se durmió, el cálculo sigue exacto.

const MS = 1000;

/**
 * Diferencia entre el reloj del servidor y el de este equipo, en ms.
 * `ahora` llega con segundos enteros (ISO 8601, "…T10:15:07-05:00"): la hora real del
 * servidor estaba entre :07,000 y :07,999, así que se le suman 500 ms para quedar en el medio.
 * La respuesta se tomó, en promedio, a mitad de camino entre que salió y llegó la petición.
 * @param {string} ahoraServidor  `ahora` de la API
 * @param {number} antesMs        Date.now() justo antes de pedir
 * @param {number} despuesMs      Date.now() justo al recibir
 */
export function calcularDesfase(ahoraServidor, antesMs, despuesMs) {
    const servidor = Date.parse(ahoraServidor) + MS / 2;
    return servidor - (antesMs + despuesMs) / 2;
}

/** Milisegundos que faltan (negativo si ya pasó). Nunca resta segundos: fin menos ahora. */
export function restanteMs(finMs, desfaseMs, ahoraLocalMs) {
    return finMs - (ahoraLocalMs + desfaseMs);
}

/** "18:42", "0:05" o "1:05:00" (con horas si el trabajo pasa de 60 min). Nunca negativo. */
export function textoReloj(ms) {
    const total = Math.max(0, Math.ceil(ms / MS));
    const horas = Math.floor(total / 3600);
    const minutos = Math.floor((total % 3600) / 60);
    const segundos = String(total % 60).padStart(2, "0");
    return horas > 0 ? `${horas}:${String(minutos).padStart(2, "0")}:${segundos}` : `${minutos}:${segundos}`;
}

/** Lo mismo, dicho para el lector de pantalla: "18 minutos 42 segundos". */
export function textoRelojHablado(ms) {
    const total = Math.max(0, Math.ceil(ms / MS));
    const horas = Math.floor(total / 3600);
    const minutos = Math.floor((total % 3600) / 60);
    const segundos = total % 60;
    const partes = [];
    if (horas) partes.push(`${horas} ${horas === 1 ? "hora" : "horas"}`);
    if (minutos) partes.push(`${minutos} ${minutos === 1 ? "minuto" : "minutos"}`);
    if (segundos || partes.length === 0) partes.push(`${segundos} ${segundos === 1 ? "segundo" : "segundos"}`);
    return partes.join(" ");
}

/** Duración guardada, como la escribe la guía: "25 min", "6 min 18 s", "45 s", "1 h 5 min". */
export function textoDuracion(segundos) {
    const s = Math.max(0, Math.round(segundos));
    const horas = Math.floor(s / 3600);
    const minutos = Math.floor((s % 3600) / 60);
    const resto = s % 60;
    if (horas > 0) return minutos > 0 ? `${horas} h ${minutos} min` : `${horas} h`;
    if (minutos > 0) return resto > 0 ? `${minutos} min ${resto} s` : `${minutos} min`;
    return `${resto} s`;
}

/** Texto del aviso «Pomodoro completado» (RF-49), con la COPIA guardada en la sesión (RN-13). */
export function textoCompletado(sesion) {
    const base = `${textoDuracion(sesion.duracion_segundos ?? sesion.duracion_planeada_segundos)} en «${sesion.tarea.titulo}».`;
    if (sesion.completados_en_ciclo === undefined) return base; // sin el dato del ciclo (lo cerró otra pestaña)
    const ciclo = `Llevas ${sesion.completados_en_ciclo} de ${sesion.pomodoros_por_ciclo} para el descanso largo.`;
    const minutos = `${sesion.descanso_minutos} ${sesion.descanso_minutos === 1 ? "minuto" : "minutos"}`;
    const descanso = sesion.descanso_largo
        ? `Te toca un descanso largo de ${minutos}.`
        : `Te toca un descanso de ${minutos}.`;
    return `${base} ${ciclo} ${descanso}`;
}

// ---------- Modal «Tomar tiempo» (RF-50, RF-51, ADR-021) ----------

export const CAMPOS_CONFIG = ["trabajo_minutos", "descanso_minutos", "descanso_largo_minutos", "pomodoros_por_ciclo"];

/**
 * Mismo criterio que src/validators/pomodoro.validator.js: un entero dentro del límite.
 * El valor llega como texto del campo ("25", "", "2.5"): un <input type="number"> con algo
 * que no es número entrega "". Devuelve "" si está bien o el mensaje para el usuario.
 */
export function errorCampoConfig(valor, limite) {
    const texto = String(valor ?? "").trim();
    const numero = Number(texto);
    const bien = /^\d+$/.test(texto) && numero >= limite.min && numero <= limite.max;
    return bien ? "" : `Escribe un número entero de ${limite.min} a ${limite.max}.`;
}

/** { campo: mensaje } con los campos que tienen error. */
export function erroresConfig(campos, limites) {
    const errores = {};
    for (const campo of CAMPOS_CONFIG) {
        const mensaje = errorCampoConfig(campos[campo], limites[campo]);
        if (mensaje) errores[campo] = mensaje;
    }
    return errores;
}

/** Los cuatro valores como números (el formulario los guarda como texto). */
export function aNumeros(campos) {
    return Object.fromEntries(CAMPOS_CONFIG.map((campo) => [campo, Number(campos[campo])]));
}

/** Los valores como texto, para los campos del formulario. */
export function aTextos(valores) {
    return Object.fromEntries(CAMPOS_CONFIG.map((campo) => [campo, String(valores[campo])]));
}

/** ¿Algún campo es distinto de la referencia? (comparación numérica: "025" = 25). */
export function sonDistintos(campos, referencia) {
    return CAMPOS_CONFIG.some((campo) => Number(campos[campo]) !== Number(referencia[campo]) || String(campos[campo]).trim() === "");
}

/** "30, 5, 15 y 4" (el texto de «Restablecer valores»). */
export function textoValores(valores) {
    return `${valores.trabajo_minutos}, ${valores.descanso_minutos}, ${valores.descanso_largo_minutos} y ${valores.pomodoros_por_ciclo}`;
}

/**
 * Cuerpo de POST /tareas/{id}/pomodoros (ADR-021 §7):
 *   - nada cambió                                  → {}
 *   - restableció los valores propios y no tocó más → { restablecer: true }
 *   - cambió algún valor                           → { configuracion, guardar_en }
 * `referencia` son los valores contra los que se compara: los que se cargaron, o los que
 * puso «Restablecer» si la tarea tenía valores propios.
 */
export function cuerpoInicio({ campos, referencia, restablecido, guardarEn }) {
    if (sonDistintos(campos, referencia)) return { configuracion: aNumeros(campos), guardar_en: guardarEn };
    if (restablecido) return { restablecer: true };
    return {};
}

// ---------- Parte B: descansos, sonido y título de la pestaña (RF-48, RF-49, RN-10) ----------

/** Botón principal del aviso «Pomodoro completado»: «Iniciar descanso (5 min)» o el largo. */
export function textoBotonDescanso(sesion) {
    return sesion.descanso_largo
        ? `Iniciar descanso largo (${sesion.descanso_minutos} min)`
        : `Iniciar descanso (${sesion.descanso_minutos} min)`;
}

/** Primera línea de la barra en descanso: «Descanso · 5 min» o «Descanso largo · 15 min». */
export function textoEstadoDescanso(descanso) {
    return `${descanso.largo ? "Descanso largo" : "Descanso"} · ${descanso.minutos} min`;
}

/** Texto del aviso «Descanso terminado». */
export function textoDescansoTerminado(descanso) {
    return `Se acabó tu ${descanso.largo ? "descanso largo" : "descanso"} de ${descanso.minutos} min. ¿Sigues con «${descanso.tarea.titulo}»?`;
}

/**
 * Descanso guardado en localStorage (RN-10: no va al servidor). Si el texto no tiene la forma
 * esperada (otro programa lo cambió, una versión vieja), se descarta en vez de romper la página.
 * @returns {{ id: string, fin: number, minutos: number, largo: boolean, tarea: { id: string, titulo: string } } | null}
 */
export function leerDescanso(texto) {
    let d;
    try { d = JSON.parse(texto); } catch { return null; }
    if (!d || typeof d !== "object") return null;
    const valido = typeof d.id === "string" && Number.isFinite(d.fin)
        && Number.isInteger(d.minutos) && d.minutos >= 1 && d.minutos <= 60
        && typeof d.largo === "boolean"
        && d.tarea && typeof d.tarea.id === "string" && typeof d.tarea.titulo === "string";
    return valido ? { id: d.id, fin: d.fin, minutos: d.minutos, largo: d.largo, tarea: { id: d.tarea.id, titulo: d.tarea.titulo } } : null;
}

export const SONIDO_FABRICA = Object.freeze({ volumen: 70, silenciado: false });

/** Volumen (0 a 100, de 5 en 5) y «Silenciar», guardados en el navegador. Lo raro vuelve al valor de fábrica. */
export function leerPreferenciasSonido(texto) {
    let p;
    try { p = JSON.parse(texto); } catch { p = null; }
    const volumen = Number.isFinite(p?.volumen) ? Math.min(100, Math.max(0, Math.round(p.volumen / 5) * 5)) : SONIDO_FABRICA.volumen;
    const silenciado = typeof p?.silenciado === "boolean" ? p.silenciado : SONIDO_FABRICA.silenciado;
    return { volumen, silenciado };
}

/** El oído no es lineal: el 50 % del control suena a «la mitad» con una curva al cuadrado. */
export function gananciaDeVolumen(volumen) {
    const v = Math.min(100, Math.max(0, volumen)) / 100;
    return v * v;
}

/**
 * Cuándo empieza cada repetición de la alarma, en segundos desde que suena: una cada
 * `periodo` s hasta `maximo` s (RF-49: «se repite hasta que respondas, máximo 30 segundos»).
 * Todas se programan de una vez en el reloj del audio, que no se frena en segundo plano.
 */
export function inicioRepeticiones(duracionSonido, periodo = 3, maximo = 30) {
    const inicios = [];
    for (let t = 0; t + duracionSonido <= maximo + 1e-9; t += periodo) inicios.push(t);
    return inicios;
}

/**
 * Título de la pestaña (RF-48): «18:42 · Enfoque» mientras trabaja, «Descanso 4:59 · Enfoque»
 * en el descanso y el nombre del aviso cuando termina. Sin nada en curso, el título normal.
 */
export function textoTitulo({ aviso, activo, descanso, restante, base }) {
    if (aviso) return `${aviso.titulo} · Enfoque`;
    if (activo) return `${textoReloj(restante)} · Enfoque`;
    if (descanso) return `Descanso ${textoReloj(restante)} · Enfoque`;
    return base;
}
