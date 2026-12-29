// server.js — Punto de entrada: arranca el servidor HTTP.
// En PHP, Apache ya está escuchando; en Node la propia app es el servidor
// y se queda corriendo hasta que se detiene el proceso.

import { env } from "./config/env.js";
import { revisarBase, revisarCompatibilidad } from "./config/db.js";
import app from "./app.js";
import { programarLimpiezaDemos } from "./helpers/limpieza-demos.js";

// El puerto sale de la variable de entorno PORT (Hostinger asigna el suyo);
// si no existe, se usa 3000 en local. config/env.js ya lo validó.
const { PORT } = env;

// En Express 5, app.listen llama a esta función TAMBIÉN cuando falla
// (por ejemplo, puerto ocupado) y le pasa el error como primer argumento.
// Si no se revisa, se imprime "Servidor funcionando" aunque no lo esté.
app.listen(PORT, async (error) => {
    if (error) {
        if (error.code === "EADDRINUSE") {
            console.error(`El puerto ${PORT} ya está en uso por otro programa.`);
            console.error("Cierra ese programa o usa otro puerto, por ejemplo: PORT=3001 npm run dev");
        } else {
            console.error("No se pudo iniciar el servidor:", error.message);
        }
        process.exit(1);
    }

    // En producción el servidor no está en localhost: Hostinger lo publica en el dominio.
    console.log(env.esProduccion ? `Servidor funcionando en el puerto ${PORT}` : `Servidor funcionando en http://localhost:${PORT}`);
    if (env.mantenimiento) console.log("MODO MANTENIMIENTO ACTIVO: todo responde 503 (MANTENIMIENTO=true).");

    // Etapa 6: se avisa de inmediato si la base no está lista, en vez de
    // descubrirlo con el primer error 503 en el navegador.
    const problema = await revisarBase();
    if (problema) {
        console.error(`Atención: la base de datos no está lista. ${problema}`);
        console.error("Mientras tanto, la API responde 503 (servicio no disponible).");
        // La limpieza de demos se programa igual: falla, lo registra y vuelve a intentar en
        // 15 minutos, cuando la base ya puede estar encendida.
        programarLimpiezaDemos();
        return;
    }

    // Una base incompatible no se arregla esperando (a diferencia de una base apagada):
    // se explica y se detiene el servidor, igual que con una variable de entorno inválida.
    // Si la consulta falla por otra causa (la base se cayó justo ahora), no se detiene: lo dirá /salud.
    const incompatible = await revisarCompatibilidad().catch(() => null);
    if (incompatible) {
        console.error(`La base de datos no es compatible. ${incompatible}`);
        process.exit(1);
    }
    console.log(`Base de datos conectada: ${env.db.database}`);

    // Iteración 9, ADR-022: borra las cuentas demo vencidas al arrancar y cada 15 minutos.
    // Solo con DEMO_ACTIVA=true; con la demo apagada no hace nada.
    if (programarLimpiezaDemos()) console.log("Limpieza de cuentas demo vencidas: al arrancar y cada 15 minutos.");
});
