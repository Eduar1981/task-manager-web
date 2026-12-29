// sesion-viva.js — Mantener la sesión abierta mientras corre un pomodoro o un descanso (ADR-024).
//
// El servidor renueva la sesión con cada petición (2 h más, hasta 12 h desde el inicio). Un
// pomodoro puede durar 120 min y un ciclo de fábrica 130 min sin que la persona toque nada: sin
// peticiones, la sesión vencería en medio. Por eso, mientras algo corre, la página pide
// GET /auth/me si lleva 10 minutos sin hablar con el servidor.
//
// Lo llama el reloj del pomodoro en cada «tic» (componentes/pomodoro.js), que sigue latiendo en
// segundo plano gracias al Web Worker. Funciones puras: se prueba con un reloj simulado.

/** Cada cuánto, como mucho, se renueva mientras algo corre. Muy por debajo de las 2 h. */
export const RENOVAR_CADA_MS = 10 * 60 * 1000;

/**
 * @param {{ renovar: () => Promise<unknown>, ultimaActividad: () => number, ahora?: () => number, cadaMs?: number }} opciones
 *   renovar: la petición que renueva (GET /auth/me); ultimaActividad: hora de la última respuesta
 *   del servidor (cualquier petición ya renueva, así no se pide de más)
 */
export function crearRenovador({ renovar, ultimaActividad, ahora = () => Date.now(), cadaMs = RENOVAR_CADA_MS }) {
    let enCurso = false;
    return {
        /**
         * ¿Toca renovar? Si toca, renueva (sin esperar) y devuelve true.
         * @param {{ hayAlgo: boolean, esDemo: boolean }} estado  hayAlgo: pomodoro o descanso en marcha
         */
        revisar({ hayAlgo, esDemo }) {
            // La demo nunca se renueva: vence con su cuenta (el servidor tampoco la renovaría).
            if (!hayAlgo || esDemo || enCurso) return false;
            if (ahora() - ultimaActividad() < cadaMs) return false;
            enCurso = true;
            Promise.resolve()
                .then(renovar)
                .catch(() => {}) // sin red: se intenta en el siguiente tic; un 401 ya lo maneja api.js
                .finally(() => { enCurso = false; });
            return true;
        },
    };
}
