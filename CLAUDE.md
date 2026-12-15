# CLAUDE.md — task-manager-web

Proyecto de **aprendizaje** de Node.js de Eduar Corrales (Shonna Tech). Aplicación de gestión de tareas personales.

## Stack
Node.js 24, Express 5 (ES Modules), MySQL/MariaDB con `mysql2` (SQL directo, sin ORM), frontend HTML + CSS + Alpine.js (versión CSP) + Fetch servido por `express.static`, pruebas con `node:test` + `supertest`. Producción: Hostinger, Web App Node.js.

## Comandos
- `npm run dev` — desarrollo con `node --watch-path=src` (solo vigila `src/`)
- `npm start` — producción
- `npm test` — pruebas (`node --test`, busca `*.test.js`)

## Estructura
- `src/app.js` configura Express (sin `listen`); `src/server.js` arranca el servidor; `src/routes/index.js` monta la API en `/api/v1`.
- Respuestas siempre con `responderExito` / `responderError` (`src/helpers/respuestas.js`): `{ ok, mensaje, datos, meta, errores }`. Tareas por `uuid`; eliminación lógica (`estado`).
- MVC (`docs/03-sdd.md` §3): `routes/` (solo método + URL + middlewares), `controllers/` (petición → modelo → respuesta), `models/` (únicos que tocan los datos; `async`, devuelven copias), `middlewares/`, `validators/`, `config/env.js` (única lectura de `process.env`); frontend en `public/`.

## Reglas del proyecto
- Seguir el **plan de aprendizaje** (`docs/plan-de-aprendizaje.md`): una etapa a la vez, explicar el concepto antes del código, comparar con PHP cuando aplique y verificar antes de avanzar.
- Se aplican los estándares de Shonna Tech: arquitectura, backend y seguridad, APIs REST, base de datos, UI/UX, pruebas, documentación y despliegue. Las excepciones se registran como ADR en `docs/decisiones/`.
- Todo cambio, mejora o refinamiento se registra en `CHANGELOG.md` (sección `[Sin publicar]`). Si cambia un requisito o el diseño, se actualiza el SRS/SDD subiendo su versión.
- Al cerrar una etapa se actualiza `docs/iteraciones.md` (hecho, pendiente, fechas de inicio, fin estimada y cierre) y la bitácora del plan.
- Validación en `src/validators/` y errores con `manejarErrores`: nunca se devuelve un stack ni un detalle técnico al cliente; el detalle va a `storage/logs/`.
- Repositorio **público**: nunca subir `.env` ni credenciales.
- Nombres de archivos y carpetas en minúsculas, sin tildes ni espacios (Hostinger es Linux).
- Commits en español con prefijo: `agrega:`, `corrige:`, `cambia:`, `docs:`, `refactor:`, `seguridad:`.
