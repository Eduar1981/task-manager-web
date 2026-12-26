// pomodoro.validator.js — Entrada de POST /tareas/{uuid}/pomodoros (iteración 11, SDD 1.20 §5, ADR-021).
//
// El cuerpo es OPCIONAL y tiene tres formas:
//   1. vacío (o sin ninguno de los campos de abajo) → se usa la configuración guardada;
//   2. { configuracion: { trabajo_minutos, descanso_minutos, descanso_largo_minutos, pomodoros_por_ciclo },
//        guardar_en: "tarea" | "todas" } → se guarda y se inicia con esos valores;
//   3. { restablecer: true } → la tarea deja sus valores propios y sigue los generales (o los de fábrica).
//
// RN-07: el cliente NUNCA manda horas ni segundos. Solo minutos y el ciclo, y el servidor los
// convierte. Cualquier otro campo (inicio, fin, duracion_planeada_segundos, resultado, o uno de
// más dentro de configuracion) se IGNORA: no llega al modelo porque `datos` se arma solo con
// los campos permitidos (lista blanca), igual que en las tareas.
//
// Validar y rechazar, no limpiar a escondidas: "25" (texto), 2.5 o 0 no se convierten; dan 400
// con el campo exacto, por ejemplo errores["configuracion.trabajo_minutos"].

import { CAMPOS, LIMITES, GUARDAR_EN } from "../config/pomodoro.js";
import { esObjeto, hayErrores } from "./comunes.js";

/** Lo que el modelo recibe cuando no hay cambios de configuración. */
export const SIN_CAMBIOS = Object.freeze({ tipo: "ninguno" });

const rango = (campo) => `Escribe un número entero de ${LIMITES[campo].min} a ${LIMITES[campo].max}.`;

function revisarValor(campo, valor) {
    if (valor === undefined) return `Falta este valor. ${rango(campo)}`;
    // Number.isInteger es falso para "25", 2.5, NaN, true y null: solo pasan enteros de JSON.
    if (!Number.isInteger(valor) || valor < LIMITES[campo].min || valor > LIMITES[campo].max) return rango(campo);
}

/**
 * @returns {{ datos: { cambio: {tipo:"ninguno"} | {tipo:"restablecer"}
 *   | {tipo:"guardar", guardarEn:"tarea"|"todas", valores:Record<string, number>} }, errores: null }
 *   | { mensaje: string, errores: Record<string, string> }}
 */
export function validarIniciar(cuerpo) {
    if (!esObjeto(cuerpo)) {
        return { mensaje: "Revisa la configuración del pomodoro.", errores: { cuerpo: "Envía los datos como un objeto JSON." } };
    }

    const tieneConfiguracion = cuerpo.configuracion !== undefined;
    const tieneGuardarEn = cuerpo.guardar_en !== undefined;
    const tieneRestablecer = cuerpo.restablecer !== undefined;

    if (!tieneConfiguracion && !tieneGuardarEn && !tieneRestablecer) return { datos: { cambio: SIN_CAMBIOS }, errores: null };

    const errores = {};
    const mensaje = "Revisa la configuración del pomodoro.";

    if (tieneRestablecer) {
        if (tieneConfiguracion || tieneGuardarEn) {
            errores.restablecer = "Envía restablecer o configuracion con guardar_en, no los dos.";
        } else if (cuerpo.restablecer !== true) {
            errores.restablecer = "Usa true para volver a los valores generales.";
        }
        return hayErrores(errores) ? { mensaje, errores } : { datos: { cambio: { tipo: "restablecer" } }, errores: null };
    }

    // configuracion y guardar_en van juntos o ninguno.
    if (!tieneConfiguracion) {
        errores.configuracion = "Envía configuracion junto con guardar_en.";
    } else if (!esObjeto(cuerpo.configuracion)) {
        errores.configuracion = `Envía un objeto con ${CAMPOS.join(", ")}.`;
    } else {
        for (const campo of CAMPOS) {
            const texto = revisarValor(campo, cuerpo.configuracion[campo]);
            if (texto) errores[`configuracion.${campo}`] = texto;
        }
    }
    if (!tieneGuardarEn) {
        errores.guardar_en = "Elige dónde guardar los cambios: tarea (solo esta tarea) o todas (todas mis tareas).";
    } else if (!GUARDAR_EN.includes(cuerpo.guardar_en)) {
        errores.guardar_en = "Usa tarea (solo esta tarea) o todas (todas mis tareas).";
    }
    if (hayErrores(errores)) return { mensaje, errores };

    // Lista blanca: solo los cuatro valores. Lo demás que venga en configuracion se descarta.
    const valores = Object.fromEntries(CAMPOS.map((campo) => [campo, cuerpo.configuracion[campo]]));
    return { datos: { cambio: { tipo: "guardar", guardarEn: cuerpo.guardar_en, valores } }, errores: null };
}
