// reloj-fondo.js — Web Worker que solo «despierta» a la página (iteración 11, parte B, SDD §2.4).
//
// Problema: con la pestaña en segundo plano, Chrome frena los setInterval de la página: primero
// a uno por segundo y, después de 5 minutos oculta, a UNO POR MINUTO. El cálculo
// «fin − ahora» seguiría exacto, pero nadie lo miraría a tiempo y la alarma sonaría tarde.
//
// Un Web Worker es un hilo aparte de la página, sin acceso al HTML. Sus temporizadores no se
// frenan así, y sus mensajes despiertan a la página al instante. Por eso el worker NO cuenta
// tiempo ni sabe del pomodoro: solo manda «tic» cada `cada` ms. La página, en cada tic, hace
// el cálculo de siempre con el reloj del servidor.
//
// Se carga como archivo propio (no como blob) para cumplir la CSP: script-src 'self'.
// En PHP no hay equivalente directo: sería como un cron que llama a la página cada segundo.

let intervalo = null;

self.addEventListener("message", (evento) => {
    const { tipo, cada } = evento.data ?? {};
    clearInterval(intervalo);
    intervalo = null;
    if (tipo === "latir" && Number.isFinite(cada) && cada >= 100) {
        intervalo = setInterval(() => self.postMessage("tic"), cada);
    }
    // tipo "parar": queda sin intervalo.
});
