# Changelog — task-manager-web

Todos los cambios importantes del proyecto se registran aquí.
Formato: [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). Versionado: [SemVer](https://semver.org/lang/es/).

## [Sin publicar]

### Corregido
- **Falso aviso "Servidor funcionando" con el puerto ocupado** (causa del problema anotado en la bitácora el 2026-12-01). En Express 5, `app.listen` ejecuta su función de aviso también cuando falla y le pasa el error como primer argumento. El código no lo revisaba: imprimía el mensaje de éxito y el proceso terminaba en silencio. Ahora `src/server.js` revisa el error, explica qué pasó (`EADDRINUSE` = puerto ocupado) y termina con código 1. Etapa 0 del plan; SDD §8.
- **Script de pruebas del SDD que fallaba en Node 24.** `node --test tests/` ya no acepta carpetas (comprobado). Se cambió a `node --test`, que busca solo los archivos `*.test.js`. SDD §9 y §10.

### Agregado
- Repositorio público en GitHub: github.com/Eduar1981/task-manager-web, con la rama `main` conectada a `origin`. Cierra la etapa 1. RNF-14.
- Repositorio Git en la rama `main`, con `core.ignorecase false` (estándar de arquitectura §3). Etapa 1.
- `.gitignore`: excluye `node_modules/` y `.env` (el repo será público). RNF-03.
- `.gitattributes`: finales de línea LF, porque producción es Linux.
- `.env.example`: plantilla sin secretos. Hoy tiene `NODE_ENV` y `PORT`; las variables de BD y JWT están comentadas hasta las etapas 6 y 7. RNF-12.
- Scripts de npm: `dev` (`node --watch`), `start` y `test`. SDD §10.
- `src/server.js`: punto de entrada que arranca el servidor; el puerto sale de `PORT` (por defecto 3000). RNF-12.
- `README.md`, `CLAUDE.md` y este `CHANGELOG.md` (estándar de arquitectura §5).

### Documentación
- **Renombrados según el estándar** (con `git mv`, para conservar el historial): `docs/fuentes/02-ambito.md` → `docs/01-ambito.md`, `03-SRS.md` → `02-srs.md`, `04-SDD.md` → `03-sdd.md`, `05-guia-de-diseno.md` → `04-guia-diseno.md` y `01-plan-de-aprendizaje.md` → `docs/plan-de-aprendizaje.md`. Referencias internas actualizadas.
- **Formato común en todos los documentos:** tabla de versión, fecha, estado y autor; tabla de control de versiones; sección final de **Preguntas abiertas** con ID PA-xx únicos en todo el proyecto.
- **Ámbito 1.2:** resumen, objetivos medibles, usuarios y roles, fases enlazadas a las etapas del plan, riesgos con ID (R-01 a R-06), probabilidad e impacto. Nuevo **R-06**: que Hostinger no ofrezca Node 24.
- **SRS 1.2:** columnas **Rol** y **Criterio de aceptación** ("Dado… cuando… entonces…") en los 25 RF; columna **Cómo se verifica** en los RNF; **reglas del negocio** RN-01 a RN-05; **matriz de roles y permisos**; columna RF en el resumen de la API. Nuevo **RNF-18** (cero CDN, ya decidido en ADR-008). No cambió el texto de ningún requisito existente.
  - Refinamiento: el criterio de RF-23 rechaza también fechas que no existen (`2026-02-30`), no solo las de formato incorrecto.
- **SDD 1.2:**
  - Corregido el script `test` (§9, §10).
  - Nuevo: `app.set('trust proxy', 1)` en producción (§6, §12.2). Sin él, detrás del proxy de Hostinger el límite de intentos de login vería una sola IP para todos y la cookie `secure` no se reconocería bien. RNF-04, RNF-06.
  - Nuevo: la cookie de sesión debe durar lo mismo que `JWT_EXPIRES_IN` (§7). RNF-04.
  - Diagramas en Mermaid: arquitectura, secuencia de "crear tarea" y entidad-relación.
  - Tablas de BD en el formato del estándar (nulo, defecto, descripción); decisiones de datos (§4.4); integraciones externas (§11: ninguna); tabla local/producción (§12.2); trazabilidad RF → tablas → rutas (§14); estado ✅/⏳ por carpeta en §3.
  - Aclarado por qué la API nunca devuelve 403.
- **ADR-001 a ADR-009** en `docs/decisiones/`: las decisiones D-01 a D-09 del SDD pasan a un archivo cada una. ADR-005 incluye la corrección del script de pruebas.
- **Nuevos:** `docs/api.md` (detalle de los 11 endpoints, sacado del SDD y el SRS) y `docs/despliegues.md` (plantilla).
- **Guía de diseño 1.4:** formato del estándar y preguntas abiertas PA-03, PA-09 y PA-10. Se recalcularon los 20 contrastes de la §2 y todos coinciden. Sin cambios de diseño.
- **Plan de aprendizaje:** etapa 0 completada, etapa 1 en curso (falta GitHub), etapa 5A en curso; lista de documentos y bitácora actualizadas.

### Diseño (aprobado por Eduar el 2026-12-09, guía 1.3)
- Base de neutros cálidos y acento terracota `#B23A1E` en lugar del índigo `#4F46E5` (G-02).
- Color de error carmesí `#BE123C` (antes `#B91C1C`) e icono de papelera en el botón Eliminar, para distinguirlo del terracota (G-07).
- Logo "T con check" (G-08); "por Shonna Tech" en login, registro y pie de página (G-04).
- Wireframes móviles P-01 a P-08 aprobados; modal como hoja inferior en móvil (G-05).

### Pendiente de decisión
Las preguntas abiertas que bloquean el diseño de la API y de la BD (antes de la etapa 2):
- **PA-01** Eliminación lógica o física de tareas (`02-srs.md` §9).
- **PA-02** Formato de la API: `/api/v1` y `{ ok, mensaje, datos }` o el formato actual (`03-sdd.md` §15).
- **PA-04** Tablas de auditoría y registro de accesos (`02-srs.md` §9).

El resto (PA-03, PA-05 a PA-12, G-01, G-03) puede esperar a su etapa.

### Cambiado
- `src/app.js` ahora solo configura Express y exporta la app, sin `listen`. Así las pruebas podrán usarla sin abrir un puerto. SDD §3.
- Paso de CommonJS (`require`) a ES Modules (`import`/`export`, `"type": "module"`). Decisión ADR-001 (antes D-01).
- `package.json`: `main` apunta a `src/server.js`, versión `0.1.0`, descripción, autor, `engines.node >= 24` y `private: true` (evita publicarlo por error en npm).
