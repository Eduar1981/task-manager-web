# task-manager-web

Aplicación web para gestionar tareas personales: crear, listar, editar, completar y eliminar tareas, cada usuario con su cuenta.
Proyecto de aprendizaje de **Node.js + Express** con calidad de portafolio, de Eduar Corrales (Shonna Tech).

> **Estado:** etapa 1 de 10 completada (ver el [plan de aprendizaje](docs/plan-de-aprendizaje.md)). Hoy el servidor responde una ruta de prueba; la API, la base de datos y la interfaz llegan en las siguientes etapas.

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
- MySQL/MariaDB (XAMPP) — a partir de la etapa 6

## Instalación local

```bash
git clone https://github.com/Eduar1981/task-manager-web.git
cd task-manager-web
npm install
cp .env.example .env      # completar valores si hace falta
npm run dev
```

Abrir <http://localhost:3000>.

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Arranca con `node --watch`: se reinicia solo al guardar cambios |
| `npm start` | Arranca en modo normal (el que usa producción) |
| `npm test` | Ejecuta las pruebas automáticas (`*.test.js`) |

## Variables de entorno

Ver [.env.example](.env.example). Hoy solo se usan `NODE_ENV` y `PORT` (por defecto 3000).

Si el puerto 3000 está ocupado, el servidor lo avisa y se detiene. Para usar otro puerto en Git Bash:

```bash
PORT=3001 npm run dev
```

## Estructura

```
docs/        Documentación (ámbito, SRS, SDD, guía de diseño, API, decisiones)
src/
  app.js     Configura Express (sin abrir puerto)
  server.js  Arranca el servidor — punto de entrada
```

La estructura completa prevista está en [docs/03-sdd.md](docs/03-sdd.md) §3.

## Documentación

| Documento | Contenido |
|---|---|
| [Plan de aprendizaje](docs/plan-de-aprendizaje.md) | Etapas, reglas de trabajo y bitácora |
| [01 · Ámbito](docs/01-ambito.md) | Qué incluye y qué no |
| [02 · SRS](docs/02-srs.md) | Requisitos funcionales y no funcionales |
| [03 · SDD](docs/03-sdd.md) | Arquitectura, base de datos, seguridad, despliegue |
| [04 · Guía de diseño](docs/04-guia-diseno.md) | Identidad visual, tokens, componentes |
| [API](docs/api.md) | Detalle de cada endpoint |
| [Decisiones (ADR)](docs/decisiones/) | Decisiones técnicas importantes |
| [Despliegues](docs/despliegues.md) | Registro de subidas a producción |
| [CHANGELOG](CHANGELOG.md) | Historial de cambios |

## Despliegue

Pendiente (etapa 9). Pasos previstos en [docs/03-sdd.md](docs/03-sdd.md) §12.2.

## Licencia

ISC
