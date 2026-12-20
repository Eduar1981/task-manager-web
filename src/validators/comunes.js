// comunes.js — Piezas que comparten todos los validadores (tareas, cuentas).

export const esObjeto = (valor) => valor !== null && typeof valor === "object" && !Array.isArray(valor);
export const hayErrores = (errores) => (Object.keys(errores).length > 0 ? errores : null);

// Cuando llegan bytes que no son UTF-8 válido (ej. una "ó" enviada en Windows-1252),
// express.json los cambia en silencio por "�" (U+FFFD). Se rechaza en vez de guardar
// un texto dañado: validar y rechazar, no limpiar a escondidas.
export const TEXTO_DANADO = "El texto tiene caracteres que no se pudieron leer. Envíalo con codificación UTF-8.";
export const estaDanado = (texto) => texto.includes("�");
