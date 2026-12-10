// server.js — Punto de entrada: arranca el servidor HTTP.
// En PHP, Apache ya está escuchando; en Node la propia app es el servidor
// y se queda corriendo hasta que se detiene el proceso.

import app from "./app.js";

// El puerto sale de una variable de entorno (Hostinger asigna el suyo);
// si no existe, se usa 3000 en local.
const PORT = Number(process.env.PORT) || 3000;

// En Express 5, app.listen llama a esta función TAMBIÉN cuando falla
// (por ejemplo, puerto ocupado) y le pasa el error como primer argumento.
// Si no se revisa, se imprime "Servidor funcionando" aunque no lo esté.
app.listen(PORT, (error) => {
    if (error) {
        if (error.code === "EADDRINUSE") {
            console.error(`El puerto ${PORT} ya está en uso por otro programa.`);
            console.error("Cierra ese programa o usa otro puerto, por ejemplo: PORT=3001 npm run dev");
        } else {
            console.error("No se pudo iniciar el servidor:", error.message);
        }
        process.exit(1);
    }

    console.log(`Servidor funcionando en http://localhost:${PORT}`);
});
