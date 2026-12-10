
const express = require("express");

// Crear la aplicación
const app = express();

// Definir el puerto
const PORT = 3000;

// Crear nuestra primera ruta
app.get("/", (req, res) => {

    res.send("¡Hola! Mi primer servidor con Node.js y Express");

});

// Iniciar el servidor
app.listen(PORT, () => {

    console.log(`Servidor funcionando en http://localhost:${PORT}`);

});
