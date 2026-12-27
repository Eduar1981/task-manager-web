// generar-sonidos.js — Crea los dos sonidos de la alarma del pomodoro (iteración 11, parte B).
//
// Los sonidos son PROPIOS: no se descargan de internet ni tienen derechos de terceros.
// Se calculan aquí, muestra por muestra, con ondas seno que se apagan poco a poco (como una
// campana) y se guardan como WAV en public/sonidos/. Si se borran, se vuelven a crear igual:
//
//     npm run sonidos
//
// Un WAV es el formato de audio más simple: una cabecera de 44 bytes y después los números
// de la onda (16 bits por muestra). En PHP se haría igual con pack('v', ...) y file_put_contents.

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MUESTRAS_POR_SEGUNDO = 22050; // calidad suficiente para un timbre y la mitad de peso que 44100
const CARPETA = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "sonidos");

/**
 * Una nota de campana: la frecuencia base más dos armónicos suaves, que se apagan con una
 * curva exponencial. El ataque de 6 ms evita el «clic» de empezar de golpe.
 */
function nota(frecuencia, inicio, duracion, volumen) {
    return { frecuencia, inicio, duracion, volumen };
}

function sintetizar(notas, duracionTotal) {
    const total = Math.round(duracionTotal * MUESTRAS_POR_SEGUNDO);
    const onda = new Float64Array(total);
    for (const n of notas) {
        const desde = Math.round(n.inicio * MUESTRAS_POR_SEGUNDO);
        const largo = Math.round(n.duracion * MUESTRAS_POR_SEGUNDO);
        for (let i = 0; i < largo && desde + i < total; i++) {
            const t = i / MUESTRAS_POR_SEGUNDO;
            const ataque = Math.min(1, t / 0.006);
            const caida = Math.exp(-t * 4.2 / n.duracion);
            const final = Math.min(1, (largo - i) / (0.02 * MUESTRAS_POR_SEGUNDO)); // sin clic al cortar
            const valor = Math.sin(2 * Math.PI * n.frecuencia * t)
                + 0.35 * Math.sin(2 * Math.PI * n.frecuencia * 2 * t) * Math.exp(-t * 6)
                + 0.12 * Math.sin(2 * Math.PI * n.frecuencia * 3.01 * t) * Math.exp(-t * 9);
            onda[desde + i] += valor * ataque * caida * final * n.volumen;
        }
    }
    // Se normaliza al 80 % del máximo: suena fuerte sin saturar.
    const pico = onda.reduce((max, v) => Math.max(max, Math.abs(v)), 0) || 1;
    return onda.map((v) => (v / pico) * 0.8);
}

function aWav(onda) {
    const datos = Buffer.alloc(onda.length * 2);
    onda.forEach((v, i) => datos.writeInt16LE(Math.round(v * 32767), i * 2));
    const cabecera = Buffer.alloc(44);
    cabecera.write("RIFF", 0, "ascii");
    cabecera.writeUInt32LE(36 + datos.length, 4);
    cabecera.write("WAVE", 8, "ascii");
    cabecera.write("fmt ", 12, "ascii");
    cabecera.writeUInt32LE(16, 16); // tamaño del bloque fmt
    cabecera.writeUInt16LE(1, 20); // PCM sin comprimir
    cabecera.writeUInt16LE(1, 22); // un canal (mono)
    cabecera.writeUInt32LE(MUESTRAS_POR_SEGUNDO, 24);
    cabecera.writeUInt32LE(MUESTRAS_POR_SEGUNDO * 2, 28); // bytes por segundo
    cabecera.writeUInt16LE(2, 32); // bytes por muestra
    cabecera.writeUInt16LE(16, 34); // bits por muestra
    cabecera.write("data", 36, "ascii");
    cabecera.writeUInt32LE(datos.length, 40);
    return Buffer.concat([cabecera, datos]);
}

// Fin del TRABAJO: tres notas que suben (do, mi, sol), claras, para llamar la atención.
const finTrabajo = sintetizar([
    nota(523.25, 0.00, 0.9, 1.0),
    nota(659.25, 0.16, 0.9, 1.0),
    nota(783.99, 0.32, 1.1, 1.0),
], 1.45);

// Fin del DESCANSO: dos pares de notas que bajan (sol, re), más graves y con otro ritmo,
// para distinguirla sin mirar: «ya terminó la pausa, vuelve al trabajo».
const finDescanso = sintetizar([
    nota(587.33, 0.00, 0.55, 1.0),
    nota(392.00, 0.18, 0.7, 0.9),
    nota(587.33, 0.62, 0.55, 1.0),
    nota(392.00, 0.80, 0.7, 0.9),
], 1.55);

mkdirSync(CARPETA, { recursive: true });
writeFileSync(join(CARPETA, "fin-trabajo.wav"), aWav(finTrabajo));
writeFileSync(join(CARPETA, "fin-descanso.wav"), aWav(finDescanso));
console.log(`Sonidos creados en ${CARPETA}: fin-trabajo.wav y fin-descanso.wav`);
