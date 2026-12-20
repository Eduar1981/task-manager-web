# ADR-018: `process.loadEnvFile()` en lugar de `dotenv`

- Fecha: 2026-12-19   - Estado: Aceptada
- Reemplaza: la fila "Configuración: `dotenv`" del SDD §1
- Relacionada con: ADR-005 (herramientas integradas de Node)

## Contexto
En la etapa 6 la app necesita leer del archivo `.env` la contraseña de la base de datos y las demás variables. El SDD planeaba el paquete `dotenv`, pero Node 24 ya trae `process.loadEnvFile()`, una función que hace lo mismo.

Se comprobó en Node 24, con el código real del proyecto:
- **No pisa las variables que ya existen:** con `A=del_sistema` en el sistema y `A=del_archivo` en `.env`, queda `del_sistema`. Eso permite que Hostinger (que define las variables en su panel) y las pruebas (`DB_NAME=task_manager_test`) manden sobre el archivo.
- **Si no existe `.env`, lanza un error con `code: "ENOENT"`.** En producción puede no haber archivo, así que ese error se ignora y cualquier otro (permisos, formato) detiene la app.

## Decisión
**Decidido por Eduar el 2026-12-19.** `src/config/env.js` llama a `process.loadEnvFile()` al principio, dentro de un `try` que solo ignora `ENOENT`. Es el único archivo que lee `process.env`, como desde la etapa 4.

## Alternativas descartadas
- **`dotenv`:** funciona igual y es muy conocido, pero es una dependencia más (que hay que instalar, actualizar y auditar) para algo que Node ya hace. Es el mismo criterio de ADR-005 (`node --watch` en lugar de nodemon, `node:test` en lugar de Jest).
- **`node --env-file=.env` en los scripts de npm:** también es nativo, pero falla si el archivo no existe (salvo con `--env-file-if-exists`) y deja la carga fuera del código, lejos de la validación de `env.js`.

## Consecuencias
- Una dependencia menos. Se exige Node ≥ 20.12, ya cubierto por `"engines": { "node": ">=24" }`.
- `.env` se lee solo al arrancar. `npm run dev` vigila solo `src/`, así que después de cambiar `.env` hay que reiniciar el servidor (Ctrl + C y `npm run dev`).
- El formato del archivo es el mismo de `dotenv` (`CLAVE=valor`, comentarios con `#`).

## Documentos actualizados
`03-sdd.md` 1.12 (§1, §7 y tabla de ADR), `README.md`, `.env.example`, `CHANGELOG.md`.
