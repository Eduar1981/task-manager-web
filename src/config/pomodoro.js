// pomodoro.js — Valores de fábrica y límites del pomodoro (iteración 11, ADR-021 §2, RF-50).
//
// UN SOLO LUGAR para estas cifras: las usan el validador (límites), el modelo (los valores
// de fábrica entran como parámetros del COALESCE al iniciar) y la respuesta de
// GET /tareas/{uuid}/configuracion-pomodoro (el modal valida con los mismos límites).
// No se guardan en la base: una tarea o un usuario sin valores propios tiene NULL.
//
// Los límites son los mismos de los CHECK de la migración 2026-12-24-configuracion-pomodoro.sql.
// Si cambian aquí, hay que cambiar también la base (otra migración).
//
// PHP: sería un config/pomodoro.php que devuelve un arreglo (return ['trabajo_minutos' => 25, …]).

export const CAMPOS = Object.freeze(["trabajo_minutos", "descanso_minutos", "descanso_largo_minutos", "pomodoros_por_ciclo"]);

export const FABRICA = Object.freeze({
    trabajo_minutos: 25,
    descanso_minutos: 5,
    descanso_largo_minutos: 15,
    pomodoros_por_ciclo: 4,
});

export const LIMITES = Object.freeze({
    trabajo_minutos: Object.freeze({ min: 1, max: 120 }),
    descanso_minutos: Object.freeze({ min: 1, max: 60 }),
    descanso_largo_minutos: Object.freeze({ min: 1, max: 60 }),
    pomodoros_por_ciclo: Object.freeze({ min: 2, max: 10 }),
});

/** Dónde se guardan los cambios del modal (RF-51): «Solo esta tarea» o «Todas mis tareas». */
export const GUARDAR_EN = Object.freeze(["tarea", "todas"]);
