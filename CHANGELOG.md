# Changelog — task-manager-web

Todos los cambios importantes del proyecto se registran aquí.
Formato: [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). Versionado: [SemVer](https://semver.org/lang/es/).

## [Sin publicar]

### Corregido
- **Falso aviso "Servidor funcionando" con el puerto ocupado** (causa del problema anotado en la bitácora el 2026-12-01). En Express 5, `app.listen` ejecuta su función de aviso también cuando falla y le pasa el error como primer argumento. El código no lo revisaba: imprimía el mensaje de éxito y el proceso terminaba en silencio. Ahora `src/server.js` revisa el error, explica qué pasó (`EADDRINUSE` = puerto ocupado) y termina con código 1. Etapa 0 del plan; SDD §8.
- **Script de pruebas del SDD que fallaba en Node 24.** `node --test tests/` ya no acepta carpetas (comprobado). Se cambió a `node --test`, que busca solo los archivos `*.test.js`. SDD §9 y §10.

### Agregado
- Repositorio Git en la rama `main`, con `core.ignorecase false` (estándar de arquitectura §3). Etapa 1.
- `.gitignore`: excluye `node_modules/` y `.env` (el repo será público). RNF-03.
- `.gitattributes`: finales de línea LF, porque producción es Linux.
- `.env.example`: plantilla sin secretos. Hoy tiene `NODE_ENV` y `PORT`; las variables de BD y JWT están comentadas hasta las etapas 6 y 7. RNF-12.
- Scripts de npm: `dev` (`node --watch`), `start` y `test`. SDD §10.
- `src/server.js`: punto de entrada que arranca el servidor; el puerto sale de `PORT` (por defecto 3000). RNF-12.
- `README.md`, `CLAUDE.md` y este `CHANGELOG.md` (estándar de arquitectura §5).

### Cambiado
- `src/app.js` ahora solo configura Express y exporta la app, sin `listen`. Así las pruebas podrán usarla sin abrir un puerto. SDD §3.
- Paso de CommonJS (`require`) a ES Modules (`import`/`export`, `"type": "module"`). Decisión ADR-001 (antes D-01).
- `package.json`: `main` apunta a `src/server.js`, versión `0.1.0`, descripción, autor, `engines.node >= 24` y `private: true` (evita publicarlo por error en npm).
