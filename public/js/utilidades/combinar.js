// combinar.js — Une varias partes de un componente de Alpine en un solo objeto.
//
// ¿Por qué no { ...a, ...b }? El operador "..." EJECUTA los getters (get conErrores())
// y copia solo el valor de ese momento: el getter dejaría de recalcularse.
// Object.defineProperties copia la definición completa, getters incluidos.

export function combinar(...partes) {
    const resultado = {};
    for (const parte of partes) Object.defineProperties(resultado, Object.getOwnPropertyDescriptors(parte));
    return resultado;
}
