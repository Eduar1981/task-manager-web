# task-manager-web

Aplicación web para gestionar tareas personales: crear, listar, editar, completar y eliminar tareas, cada usuario con su cuenta.
Proyecto de aprendizaje de **Node.js + Express** con calidad de portafolio, de Eduar Corrales (Shonna Tech).

> **Estado:** etapa 6 en curso (ver [iteraciones](docs/iteraciones.md)). La API `/api/v1/tareas` y la interfaz están completas; las tareas se guardan en MySQL/MariaDB. El login llega en la etapa 7.

## Stack

| Capa | Tecnología |
|---|---|
| Servidor | Node.js 24, Express 5 (ES Modules) |
| Base de datos | MySQL / MariaDB con `mysql2` (etapa 6) |
| Frontend | HTML + CSS + Alpine.js + Fetch (etapa 5B) |
| Pruebas | `node:test` + `supertest` (etapa 8) |
| Producción | Hostinger (Web App Node.js) |

## Requisitos

- Node.js 24 o superior (`node -v`)
- npm 11 o superior
- MySQL 8 o MariaDB 10.6 o superior (XAMPP, o el instalador de MariaDB)

## Instalación local

```bash
git clone https://github.com/Eduar1981/task-manager-web.git
cd task-manager-web
npm install
cp .env.example .env
```

**Base de datos (una sola vez).** La app usa su propio usuario de MySQL con permisos mínimos, nunca `root`:

1. Copia el script a un archivo que Git ignora y, en la copia, cambia `CAMBIA_ESTA_CLAVE` por una contraseña tuya:
   ```bash
   cp database/usuario-app.sql database/usuario-app.local.sql
   ```
2. Crea las bases `task_manager` y `task_manager_test` y el usuario `task_manager`, y borra la copia:
   ```bash
   mariadb -u root -p < database/usuario-app.local.sql
   rm database/usuario-app.local.sql
   ```
3. Crea las tablas en las dos bases:
   ```bash
   mariadb -u root -p task_manager      < database/schema.sql
   mariadb -u root -p task_manager_test < database/schema.sql
   ```
4. En `.env`, pon esa contraseña en `DB_PASSWORD`. El archivo `.env` nunca se sube.

Luego:

```bash
npm run dev
```

Abrir <http://localhost:3000>. La consola dice `Base de datos conectada: task_manager`; si algo falta, dice qué corregir.

> Si tienes más de un MySQL/MariaDB instalado (por ejemplo, MAMP y MariaDB), cada uno usa un puerto distinto. Si la app dice "usuario o contraseña incorrectos" pero `mariadb.exe` sí entra, revisa en qué puerto está tu servidor (`SELECT @@port;`) y ponlo en `DB_PORT`.

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Arranca con `node --watch-path=src`: se reinicia solo al guardar cambios en `src/` |
| `npm start` | Arranca en modo normal (el que usa producción) |
| `npm test` | Ejecuta las pruebas automáticas (`*.test.js`) |

## Variables de entorno

Ver [.env.example](.env.example): `NODE_ENV`, `PORT` (por defecto 3000) y las de la base de datos (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`). Node las lee del archivo `.env` con `process.loadEnvFile()` (ADR-018); las variables que ya existen en el sistema tienen prioridad. Después de cambiar `.env`, reinicia el servidor.

Si el puerto 3000 está ocupado, el servidor lo avisa y se detiene. Para usar otro puerto en Git Bash:

```bash
PORT=3001 npm run dev
```

## Estructura

```
docs/                 Documentación (ámbito, SRS, SDD, guía de diseño, API, decisiones)
src/
  app.js              Configura Express (sin abrir puerto)
  server.js           Arranca el servidor — punto de entrada
  config/
    env.js            Lee y valida PORT y NODE_ENV
  routes/
    index.js          Monta la API en /api/v1 (+ /salud, 404 en JSON)
    tareas.routes.js  Método + URL + middlewares + controlador
  controllers/
    tareas.controller.js  Lee la petición, llama al modelo, responde
  models/
    tarea.model.js    Único que toca los datos (en memoria hasta la etapa 6)
  validators/
    tarea.validator.js  Reglas de entrada (límites, prioridad, fechas)
  middlewares/
    validar.js        Ejecuta un validador → 400 con errores por campo
    exigirJson.js     415 si el cuerpo no es JSON
    noEncontrado.js   404 y 405 en JSON
    manejarErrores.js Errores sin detalles técnicos (RNF-07)
  helpers/
    respuestas.js     Formato único { ok, mensaje, datos }
    fechas.js         Fechas en hora de Colombia
    registrarError.js Detalle técnico → storage/logs/
storage/logs/         Log de errores por día (no se sube a git)
```

## Probar la API

Con el servidor corriendo (`npm run dev`):

- Abrir [docs/api.http](docs/api.http) en VS Code con la extensión **REST Client** y pulsar *Send Request*, o
- con curl:

```bash
curl http://localhost:3000/api/v1/salud
curl -X POST http://localhost:3000/api/v1/tareas -H "Content-Type: application/json" -d '{"titulo":"Mi primera tarea"}'
curl http://localhost:3000/api/v1/tareas
```

Detalle de cada endpoint: [docs/api.md](docs/api.md).

La estructura completa prevista está en [docs/03-sdd.md](docs/03-sdd.md) §3.

## Documentación

| Documento | Contenido |
|---|---|
| [Plan de aprendizaje](docs/plan-de-aprendizaje.md) | Etapas, reglas de trabajo y bitácora |
| [Iteraciones](docs/iteraciones.md) | Qué se hizo y qué falta en cada etapa, con fechas |
| [01 · Ámbito](docs/01-ambito.md) | Qué incluye y qué no |
| [02 · SRS](docs/02-srs.md) | Requisitos funcionales y no funcionales |
| [03 · SDD](docs/03-sdd.md) | Arquitectura, base de datos, seguridad, despliegue |
| [04 · Guía de diseño](docs/04-guia-diseno.md) | Identidad visual, tokens, componentes |
| [API](docs/api.md) | Detalle de cada endpoint ([colección de pruebas](docs/api.http)) |
| [Decisiones (ADR)](docs/decisiones/) | Decisiones técnicas importantes |
| [Despliegues](docs/despliegues.md) | Registro de subidas a producción |
| [CHANGELOG](CHANGELOG.md) | Historial de cambios |

## Despliegue

Pendiente (etapa 9). Pasos previstos en [docs/03-sdd.md](docs/03-sdd.md) §12.2.

## Licencia

ISC
