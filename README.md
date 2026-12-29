# task-manager-web

**Enfoque** es una aplicación web para gestionar tareas personales: crear, listar, editar, completar y eliminar tareas, cada usuario con su cuenta.
Proyecto de aprendizaje de **Node.js + Express** con calidad de portafolio, de Eduar Corrales (Shonna Tech).

En la interfaz la app se llama **Enfoque** y se publicará en `enfoque.shonnatech.com`. El repositorio, la base de datos, la API y las variables conservan el nombre técnico `task-manager-web`.

> **Estado:** versión **1.0.0**, lista para Hostinger y todavía en local (ver [iteraciones](docs/iteraciones.md)). Cuentas con login, tareas con búsqueda, filtros y orden, pomodoro con descansos, alarmas y exportación de tiempos, demo opcional; datos en MariaDB; 537 pruebas automáticas (`npm test`). Sigue la primera subida a Hostinger (iteración 9).

## Stack

| Capa | Tecnología |
|---|---|
| Servidor | Node.js 24, Express 5 (ES Modules) |
| Base de datos | MariaDB 10.11.8 o superior con `mysql2` |
| Frontend | HTML + CSS + Alpine.js + Fetch (etapa 5B) |
| Pruebas | `node:test` + `supertest` (etapa 8) |
| Producción | Hostinger (Web App Node.js) |

## Requisitos

- Node.js 24 o superior (`node -v`)
- npm 11 o superior
- **MariaDB 10.11.8 o superior** (el instalador de MariaDB). No funciona con MySQL: si la base no sirve, el servidor lo explica al arrancar y se detiene (SDD §4.6)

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

**Secretos de la sesión (una sola vez).** `JWT_SECRET` firma la cookie de sesión y `CSRF_SECRET` el token CSRF; sin ellos el servidor no arranca. Cada uno debe tener mínimo 32 caracteres y ser distinto del otro. Genera uno con este comando, cópialo en `.env` y repite para el segundo:

```bash
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

Si cambias `JWT_SECRET`, todas las sesiones abiertas se cierran.

Luego:

```bash
npm run dev
```

Abrir <http://localhost:3000>: sin sesión te lleva al login, donde puedes crear tu cuenta. La consola dice `Base de datos conectada: task_manager`; si algo falta, dice qué corregir.

> Si tienes más de un MySQL/MariaDB instalado (por ejemplo, MAMP y MariaDB), cada uno usa un puerto distinto. Si la app dice "usuario o contraseña incorrectos" pero `mariadb.exe` sí entra, revisa en qué puerto está tu servidor (`SELECT @@port;`) y ponlo en `DB_PORT`.

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Arranca con `node --watch-path=src`: se reinicia solo al guardar cambios en `src/` |
| `npm start` | Arranca en modo normal (el que usa producción) |
| `npm run demo:local` | Prueba la demo en `http://localhost:3001/login.html`: demo encendida, registro cerrado y **solo** la base `task_manager_test` (si queda conectado a otra, no arranca). No cambia el `.env`. Con `npm run demo:local -- 6m` cada demo dura 6 minutos |
| `npm test` | Ejecuta las pruebas automáticas de `tests/` (unas 150, ~20 s) contra la base `task_manager_test`, que vacían al empezar; nunca tocan `task_manager`. Necesitan el `.env` local y las tablas creadas en la base de pruebas |

## Variables de entorno

Ver [.env.example](.env.example): `NODE_ENV`, `PORT` (por defecto 3000), las de la base de datos (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`) las de la sesión (`JWT_SECRET`, `JWT_EXPIRES_IN` —cuánto dura sin uso, por defecto `2h`—, `SESION_MAXIMA` —el tope desde el inicio de sesión, por defecto `12h`, ADR-024— y `CSRF_SECRET`) `MANTENIMIENTO` (`true` hace que todo responda la página 503 mientras se actualiza producción) y `REGISTRO_ABIERTO` (`false` cierra el registro de cuentas; si falta, queda cerrado en producción y abierto en local, ADR-023). Node las lee del archivo `.env` con `process.loadEnvFile()` (ADR-018); las variables que ya existen en el sistema tienen prioridad. Después de cambiar `.env`, reinicia el servidor.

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
    env.js            Única lectura de process.env; valida puerto, base y secretos
    db.js             Pool de conexiones mysql2
  routes/
    index.js          Monta la API en /api/v1 (+ /salud, 404 en JSON)
    auth.routes.js    Registro, login, logout y /me
    tareas.routes.js  Método + URL + middlewares + controlador
  controllers/
    auth.controller.js    Cuentas y sesión
    tareas.controller.js  Lee la petición, llama al modelo, responde
  models/
    tarea.model.js    Tareas en SQL con consultas preparadas
    usuario.model.js  Cuentas (el hash solo sale para el login)
    log-acceso.model.js  Registro de accesos (log_accesos)
  validators/
    tarea.validator.js  Reglas de entrada (límites, prioridad, fechas)
    auth.validator.js   Nombre, correo y contraseña
  middlewares/
    autenticar.js     401 sin sesión; deja req.usuario
    verificar-csrf.js  403 sin token CSRF válido
    limitar-intentos.js  429 en login y registro
    paginas-privadas.js  / exige sesión (redirige al login)
    validar.js        Ejecuta un validador → 400 con errores por campo
    exigir-json.js     415 si el cuerpo no es JSON
    no-encontrado.js   404 y 405 en JSON
    manejar-errores.js Errores sin detalles técnicos (RNF-07)
  helpers/
    respuestas.js     Formato único { ok, mensaje, datos }
    fechas.js         Fechas en hora de Colombia
    sesion.js         Cookie de sesión (JWT) y token CSRF
    registrar-error.js Detalle técnico → storage/logs/
public/               Interfaz: index.html, login.html, registro.html, css/, js/, errores/
database/             schema.sql y scripts de la base
storage/logs/         Log de errores por día (no se sube a git)
tests/                Pruebas automáticas (node:test + supertest)
```

## Probar la API

Con el servidor corriendo (`npm run dev`):

- Abrir [docs/api.http](docs/api.http) en VS Code con la extensión **REST Client** y pulsar *Send Request*, o
- con curl:

```bash
curl http://localhost:3000/api/v1/salud

# Las tareas exigen sesión: el login guarda las cookies en sesion.txt (-c) y las siguientes las envían (-b)
curl -c sesion.txt -H "Content-Type: application/json" -d '{"correo":"tu@correo.com","password":"tu-clave"}' http://localhost:3000/api/v1/auth/login
curl -b sesion.txt http://localhost:3000/api/v1/tareas

# Crear o cambiar algo exige además el token CSRF (está en la cookie csrf_token de sesion.txt)
CSRF=$(grep csrf_token sesion.txt | cut -f7)
curl -b sesion.txt -H "X-CSRF-Token: $CSRF" -H "Content-Type: application/json" -d '{"titulo":"Mi primera tarea"}' http://localhost:3000/api/v1/tareas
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
| [Guía de despliegue](docs/despliegue-hostinger.md) | Cómo subir, actualizar y volver atrás en Hostinger |
| [Despliegues](docs/despliegues.md) | Registro de subidas a producción |
| [CHANGELOG](CHANGELOG.md) | Historial de cambios |

## Despliegue

Todavía no está en producción. Se publicará en `https://enfoque.shonnatech.com` como Web App Node.js de Hostinger. Paso a paso, variables de entorno (sin valores) y vuelta atrás en [docs/despliegue-hostinger.md](docs/despliegue-hostinger.md).

## Licencia

ISC
