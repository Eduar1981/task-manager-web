// env.js — Lee y VALIDA las variables de entorno en un solo lugar (etapas 4 y 6).
//
// ¿Por qué? Si cada archivo lee process.env por su cuenta, un valor mal escrito
// (PORT=abc) se descubre tarde y lejos de la causa. Aquí se revisa todo al
// arrancar: si algo está mal, el servidor no inicia y dice exactamente qué corregir.
//
// Comparación con PHP: es como un config.php que lee getenv() una vez y el
// resto del proyecto usa sus constantes.

// Etapa 6 (ADR-018): carga el archivo .env con la función que ya trae Node,
// sin instalar dotenv. NO pisa las variables que ya existen: en Hostinger
// (que las define en su panel) o en una prueba con DB_NAME=task_manager_test,
// manda el valor del sistema. Si no hay archivo .env (ENOENT), se sigue con
// las variables del sistema; cualquier otro error (permisos, formato) sí detiene.
try {
    process.loadEnvFile();
} catch (error) {
    if (error.code !== "ENOENT") throw error;
}

const ENTORNOS = ["development", "production", "test"];

const errores = [];

const NODE_ENV = process.env.NODE_ENV || "development";
if (!ENTORNOS.includes(NODE_ENV)) {
    errores.push(`NODE_ENV="${NODE_ENV}" no es válido. Usa: ${ENTORNOS.join(", ")}.`);
}

/** Número entero entre 1 y 65535 (puertos), o registra el error. */
function leerPuerto(nombre, porDefecto) {
    const texto = process.env[nombre] || porDefecto;
    const numero = Number(texto);
    if (!Number.isInteger(numero) || numero < 1 || numero > 65535) {
        errores.push(`${nombre}="${texto}" no es válido. Debe ser un número entero entre 1 y 65535.`);
    }
    return numero;
}

/** Texto obligatorio, o registra el error. */
function leerObligatoria(nombre, ejemplo) {
    const valor = process.env[nombre]?.trim();
    if (!valor) errores.push(`Falta ${nombre}. Agrégala al archivo .env, por ejemplo: ${nombre}=${ejemplo}`);
    return valor;
}

const PORT = leerPuerto("PORT", "3000");

// Base de datos (etapa 6). El usuario es el propio de la app, NUNCA root (mínimo privilegio).
const DB_HOST = process.env.DB_HOST?.trim() || "127.0.0.1";
const DB_PORT = leerPuerto("DB_PORT", "3306");
const DB_USER = leerObligatoria("DB_USER", "task_manager");
const DB_NAME = leerObligatoria("DB_NAME", "task_manager");
// La contraseña puede ir vacía en local; nunca se imprime, ni siquiera en un error.
const DB_PASSWORD = process.env.DB_PASSWORD ?? "";

if (DB_USER === "root") {
    errores.push('DB_USER=root no está permitido: crea el usuario de la aplicación con database/usuario-app.sql y usa DB_USER=task_manager.');
}

// Sesión (etapa 7, ADR-004). JWT_SECRET firma los tokens: quien lo conozca puede
// fabricar una sesión de cualquier usuario. Por eso es largo, aleatorio, distinto en
// cada entorno y nunca se sube a GitHub. Se genera con:
//   node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
const MINIMO_SECRETO = 32;
const JWT_SECRET = process.env.JWT_SECRET ?? "";
if (JWT_SECRET.length < MINIMO_SECRETO || JWT_SECRET.startsWith("cambiar_por")) {
    errores.push(`JWT_SECRET falta o es muy corto (mínimo ${MINIMO_SECRETO} caracteres aleatorios). Genéralo con: node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"`);
}

// Token CSRF (ADR-014): otro secreto, DISTINTO del JWT. Si uno se filtra, el otro sigue protegiendo.
const CSRF_SECRET = process.env.CSRF_SECRET ?? "";
if (CSRF_SECRET.length < MINIMO_SECRETO || CSRF_SECRET.startsWith("otra_cadena")) {
    errores.push(`CSRF_SECRET falta o es muy corto (mínimo ${MINIMO_SECRETO} caracteres aleatorios). Genéralo igual que JWT_SECRET.`);
} else if (CSRF_SECRET === JWT_SECRET) {
    errores.push("CSRF_SECRET debe ser distinto de JWT_SECRET.");
}

// Duración de la sesión: un número y una unidad (s, m, h, d). Ej.: 2h, 30m, 1d.
// Se convierte a segundos una sola vez y se usa para el JWT Y para la cookie,
// así los dos vencen al mismo tiempo (SDD §7).
const UNIDADES = { s: 1, m: 60, h: 3600, d: 86400 };

/** Duración «número + unidad» (2h, 30m) en segundos, entre un mínimo y un máximo, o registra el error. */
function leerDuracion(nombre, porDefecto, { minimo, textoMinimo, maximo, textoMaximo }) {
    const texto = process.env[nombre]?.trim() || porDefecto;
    const partes = /^(\d+)([smhd])$/.exec(texto);
    const segundos = partes ? Number(partes[1]) * UNIDADES[partes[2]] : 0;
    if (!partes || segundos < minimo || (maximo && segundos > maximo)) {
        const rango = maximo ? `entre ${textoMinimo} y ${textoMaximo}` : `de mínimo ${textoMinimo}`;
        errores.push(`${nombre}="${texto}" no es válido. Usa un número y una unidad (s, m, h, d) ${rango}, ej. ${porDefecto}.`);
    }
    return segundos;
}

/** Número entero entre un mínimo y un máximo, o registra el error. */
function leerEntero(nombre, porDefecto, minimo, maximo) {
    const texto = process.env[nombre]?.trim() || String(porDefecto);
    const numero = Number(texto);
    if (!Number.isInteger(numero) || numero < minimo || numero > maximo) {
        errores.push(`${nombre}="${texto}" no es válido. Debe ser un número entero entre ${minimo} y ${maximo}.`);
    }
    return numero;
}

// ADR-024: la sesión se renueva con el uso. JWT_EXPIRES_IN es cuánto dura SIN uso (2 h);
// SESION_MAXIMA es el tope desde el inicio de sesión, aunque se use sin parar (12 h).
const SESION_SEGUNDOS = leerDuracion("JWT_EXPIRES_IN", "2h", { minimo: 60, textoMinimo: "1 minuto" });
const SESION_MAXIMA_SEGUNDOS = leerDuracion("SESION_MAXIMA", "12h", { minimo: 60, textoMinimo: "1 minuto", maximo: 7 * 86400, textoMaximo: "7 días" });
if (SESION_MAXIMA_SEGUNDOS > 0 && SESION_SEGUNDOS > 0 && SESION_MAXIMA_SEGUNDOS < SESION_SEGUNDOS) {
    errores.push(`SESION_MAXIMA (${process.env.SESION_MAXIMA}) no puede ser menor que JWT_EXPIRES_IN (${process.env.JWT_EXPIRES_IN ?? "2h"}).`);
}

// Modo mantenimiento (etapa 9, P-08): con MANTENIMIENTO=true la app responde 503 a todo
// mientras se actualiza. En Hostinger se cambia en las variables de la Web App y se reinicia.
const textoMantenimiento = process.env.MANTENIMIENTO?.trim().toLowerCase() || "false";
if (!["true", "false"].includes(textoMantenimiento)) {
    errores.push(`MANTENIMIENTO="${process.env.MANTENIMIENTO}" no es válido. Usa true o false.`);
}

// Registro de cuentas (etapa 9, ADR-023): con REGISTRO_ABIERTO=false nadie puede crear cuentas
// (POST /auth/registro responde 403). Si falta, se cierra en producción y se abre en local y en
// las pruebas: olvidar la variable en Hostinger deja el registro CERRADO, que es el lado seguro.
const textoRegistro = process.env.REGISTRO_ABIERTO?.trim().toLowerCase() || (NODE_ENV === "production" ? "false" : "true");
if (!["true", "false"].includes(textoRegistro)) {
    errores.push(`REGISTRO_ABIERTO="${process.env.REGISTRO_ABIERTO}" no es válido. Usa true o false.`);
}

// Demo con cuenta temporal por visitante (iteración 9, aprobado por Eduar el 2026-12-28).
// Apagada por defecto en TODOS los entornos: se enciende a propósito con DEMO_ACTIVA=true.
//   DEMO_DURACION        cuánto dura cada cuenta demo (2h); el JWT y la cookie vencen a la misma hora.
//   DEMO_MAXIMO_ACTIVAS  demos vigentes al mismo tiempo (50); con dos clics a la vez puede pasarse por 1 o 2.
//   DEMO_POR_IP          demos creadas por IP cada hora (5).
const textoDemo = process.env.DEMO_ACTIVA?.trim().toLowerCase() || "false";
if (!["true", "false"].includes(textoDemo)) {
    errores.push(`DEMO_ACTIVA="${process.env.DEMO_ACTIVA}" no es válido. Usa true o false.`);
}
const DEMO_SEGUNDOS = leerDuracion("DEMO_DURACION", "2h", { minimo: 300, textoMinimo: "5 minutos", maximo: 86400, textoMaximo: "24 horas" });
const DEMO_MAXIMO_ACTIVAS = leerEntero("DEMO_MAXIMO_ACTIVAS", 50, 1, 1000);
const DEMO_POR_IP = leerEntero("DEMO_POR_IP", 5, 1, 100);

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
    mantenimiento: textoMantenimiento === "true",
    registroAbierto: textoRegistro === "true",
    demo: Object.freeze({
        activa: textoDemo === "true",
        segundos: DEMO_SEGUNDOS,
        maximoActivas: DEMO_MAXIMO_ACTIVAS,
        porIp: DEMO_POR_IP,
    }),
    db: Object.freeze({ host: DB_HOST, port: DB_PORT, user: DB_USER, password: DB_PASSWORD, database: DB_NAME }),
    sesion: Object.freeze({ secreto: JWT_SECRET, segundos: SESION_SEGUNDOS, maximaSegundos: SESION_MAXIMA_SEGUNDOS, secretoCsrf: CSRF_SECRET }),
});
