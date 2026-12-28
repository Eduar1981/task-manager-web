// csv.js — Arma un CSV que Excel en español abre bien con doble clic (iteración 11, ADR-020, RNF-21).
//
// Excel en español (es-CO) usa la COMA como separador decimal y, justamente por eso,
// el PUNTO Y COMA para separar columnas. Este archivo sigue esas dos reglas:
//   - columnas separadas por ";" y líneas terminadas en "\r\n";
//   - números con coma decimal y SIN comillas, para que Excel los tome como números
//     y los pueda sumar ("25,00", no "25.00" ni "\"25,00\"").
//
// Y evita las dos trampas de ADR-020:
//   1. Tildes dañadas: el archivo empieza con el BOM de UTF-8 (bytes EF BB BF). Sin él,
//      Excel en Windows lee «Diseño» como «DiseÃ±o».
//   2. Inyección de fórmulas (OWASP «CSV Injection»): un texto que empieza por =, +, -
//      o @ (aunque tenga espacios antes) Excel lo ejecuta como fórmula. Se le antepone
//      un apóstrofo: Excel lo muestra como texto y no lo ejecuta. El texto del usuario
//      no se cambia por dentro (estándar UI/UX §5.0).
//
// En PHP sería fputcsv($f, $fila, ';'), más el BOM y el apóstrofo a mano: fputcsv no los pone.

export const BOM = "\uFEFF";
const SEPARADOR = ";";
const FIN_DE_LINEA = "\r\n";

// Peligroso: =, +, - o @ como primer carácter visible (los espacios de antes no protegen),
// o un texto que empieza por tabulador o retorno de carro.
const PELIGROSO = /^(?:\s*[=+\-@]|[\t\r])/;

/** Antepone «'» si Excel trataría el texto como fórmula. */
export function protegerFormula(texto) {
    return PELIGROSO.test(texto) ? `'${texto}` : texto;
}

/**
 * Campo de texto: protegido contra fórmulas y entre comillas dobles, con las internas
 * duplicadas. Así un «;», unas comillas o un salto de línea quedan dentro del campo.
 */
export function campoTexto(texto) {
    return `"${protegerFormula(String(texto)).replaceAll('"', '""')}"`;
}

/**
 * Número con coma decimal y una cantidad fija de decimales, a partir de un ENTERO de
 * centésimas, milésimas… (`unidades` = valor × 10^decimales). Trabajar con enteros evita
 * los errores de los decimales binarios: 0.1 + 0.2 no es 0.3 en JavaScript.
 *   decimalConComa(630, 2) → "6,30"     decimalConComa(4167, 4) → "0,4167"
 */
export function decimalConComa(unidades, decimales) {
    const escala = 10 ** decimales;
    const entero = Math.floor(unidades / escala);
    const fraccion = String(unidades % escala).padStart(decimales, "0");
    return `${entero},${fraccion}`;
}

/**
 * El archivo completo: BOM, encabezado y filas. Cada fila ya trae sus campos listos
 * (campoTexto para textos; números y fechas tal cual, porque los arma el servidor).
 * El encabezado va sin comillas, tal como lo aprobó Eduar: son nombres fijos del servidor,
 * sin «;», comillas ni signos al principio.
 * @param {string[]} encabezado
 * @param {string[][]} filas
 */
export function armarCsv(encabezado, filas) {
    const lineas = [encabezado, ...filas].map((campos) => campos.join(SEPARADOR));
    return BOM + lineas.join(FIN_DE_LINEA) + FIN_DE_LINEA;
}
