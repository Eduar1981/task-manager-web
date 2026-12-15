// env.js — Lee y VALIDA las variables de entorno en un solo lugar (etapa 4).
//
// ¿Por qué? Si cada archivo lee process.env por su cuenta, un valor mal escrito
// (PORT=abc) se descubre tarde y lejos de la causa. Aquí se revisa todo al
// arrancar: si algo está mal, el servidor no inicia y dice exactamente qué corregir.
//
// Comparación con PHP: es como un config.php que lee getenv() una vez y el
// resto del proyecto usa sus constantes.
//
// Etapa 6: se agregan las variables de la base de datos (DB_HOST, DB_USER…)
// y se cargan desde .env con dotenv. Etapa 7: JWT_SECRET y CSRF_SECRET.

const ENTORNOS = ["development", "production", "test"];

const errores = [];

const NODE_ENV = process.env.NODE_ENV || "development";
if (!ENTORNOS.includes(NODE_ENV)) {
    errores.push(`NODE_ENV="${NODE_ENV}" no es válido. Usa: ${ENTORNOS.join(", ")}.`);
}

const textoPuerto = process.env.PORT || "3000";
const PORT = Number(textoPuerto);
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
    errores.push(`PORT="${textoPuerto}" no es válido. Debe ser un número entero entre 1 y 65535.`);
}

// Fallar rápido y claro: sin stack, solo qué corregir (mismo estilo que server.js
// con el puerto ocupado). Es mejor no arrancar que arrancar con datos malos.
if (errores.length > 0) {
    console.error("No se pudo iniciar: la configuración tiene errores.");
    for (const error of errores) console.error(`  - ${error}`);
    process.exit(1);
}

/** Configuración validada. Object.freeze: nadie puede cambiarla por accidente. */
export const env = Object.freeze({
    NODE_ENV,
    PORT,
    esProduccion: NODE_ENV === "production",
});
