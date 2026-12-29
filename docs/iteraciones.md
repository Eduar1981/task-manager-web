# Iteraciones — task-manager-web

| Versión | Fecha | Estado | Autor |
|---|---|---|---|
| 1.18 | 2026-12-29 | En revisión | Eduar Corrales — Shonna Tech |

## Control de versiones

| Versión | Fecha | Cambios | Requisitos afectados |
|---|---|---|---|
| 1.0 | 2026-12-09 | Versión inicial: estado de las etapas 0 a 10 del plan con lo hecho, lo pendiente, los requisitos y las decisiones de cada una. Cierre de la etapa 3 | — |
| 1.1 | 2026-12-15 | Cierre de la iteración 4 (MVC) | RNF-11 |
| 1.2 | 2026-12-15 | Avance de la iteración 5A: escritorio, ajustes de ADR-013 y decisiones PA-03, PA-10 y G-01 | RNF-15 |
| 1.3 | 2026-12-15 | **Cierre de la iteración 5A.** Mockups de escritorio aprobados, G-03 y PA-14 resueltas; buscar y ordenar se agregan a la 5B (API y pantalla) y a la 6 (SQL) | RF-25, RF-26, RF-36 |
| 1.4 | 2026-12-15 | Avance de la 5B: crear, editar, completar y eliminar desde la interfaz (formulario P-05, detalle P-06, avisos P-07); `toast.js` pasa a llamarse `avisos.js` | RF-30, RF-32, RF-34 |
| 1.5 | 2026-12-17 | Páginas de error P-08 (404, 500, aviso y página "Sin conexión" con Service Worker, ADR-016 y ADR-017); 401 y 403 pasan a la etapa 7 y 503 al despliegue | RNF-07, RNF-20 |
| 1.6 | 2026-12-19 | Checklist de accesibilidad y Lighthouse (5B) | RNF-16 |
| 1.7 | 2026-12-19 | **Cierre de la iteración 5B** (versión 0.5.0). Login, registro, `auth.js` y páginas 401/403 pasan a la iteración 7; la página 503 a la 9 | RF-25, RF-26, RF-30 a RF-34, RF-36, RNF-15 a RNF-18 |
| 1.8 | 2026-12-19 | Iteración 6 implementada y verificada (base de datos); `dotenv` reemplazado por `process.loadEnvFile()` (ADR-018) | RNF-02, RNF-03, RNF-12 |
| 1.9 | 2026-12-19 | **Cierre de la iteración 6** (versión 0.6.0) | RNF-02, RNF-03, RNF-12 |
| 1.17 | 2026-12-28 | **Cierre de la iteración 11** (versión 0.9.0): exportación de tiempos y avisos arriba (guía 1.16). Se quita la «prueba real de 7 min», que no ocurrió: la base real muestra un pomodoro completado de 1500 s el 2026-12-28 | RF-34, RF-40 a RF-52, RNF-21 a RNF-24 |
| 1.18 | 2026-12-29 | Iteración 9 retomada el 2026-12-28 (preparación para Hostinger): lo hecho hasta la **versión 1.0.0** (sin etiqueta: se crea al desplegar) y lo que falta en Hostinger. La app pasa a llamarse «Enfoque» (`enfoque.shonnatech.com`) | RNF-05, RNF-25, RNF-26 |
| 1.16 | 2026-12-26 | Iteración 11: paso 3 hecho (interfaz, partes A y B, aprobadas por Eduar) y paso 4 programado (exportación, por probar). Versión 0.9.0 preparada | RF-38, RF-40 a RF-52, RNF-21 a RNF-24 |
| 1.15 | 2026-12-21 | **Iteración 11 (pomodoro) iniciada**, antes de la 10 y la 9 (orden decidido por Eduar). Paso 1: requisitos, diseño y mockups | RF-13, RF-16, RF-40 a RF-49, RN-07 a RN-12, RNF-21 a RNF-23 |
| 1.14 | 2026-12-21 | Iteración 9 **en pausa** por decisión de Eduar: la app sigue en local por ahora | RNF-05 |
| 1.13 | 2026-12-21 | Iteración 9 iniciada: preparación local (modo mantenimiento, nombres en minúsculas, `schema.sql` sin usuario de prueba) | RNF-05 |
| 1.12 | 2026-12-19 | Versión 1.1 planeada: función de pomodoro (decidido por Eduar) | — |
| 1.11 | 2026-12-19 | **Cierre de la iteración 8** (versión 0.8.0): 149 pruebas automáticas | RNF-13 |
| 1.10 | 2026-12-19 | **Cierre de la iteración 7** (versión 0.7.0). Un 401 lleva a la página 401 (SDD 1.14), no directo al login | RF-01 a RF-08, RF-35, RNF-01, RNF-04, RNF-06, RNF-19, RNF-20 |

---

## Cómo se usa este documento

- Una **iteración** es una etapa del [plan de aprendizaje](plan-de-aprendizaje.md). Aquí se detalla **qué se creó y qué falta** en cada una, tomado del SRS, el SDD, la guía de diseño y los ADR.
- **Fechas** (el mismo patrón de las tareas, ADR-013):
  - **Inicio:** cuándo empezó la iteración.
  - **Fin estimada:** aproximada; se ajusta cuando haga falta.
  - **Cierre:** la fecha real en que se cumplió el criterio de salida.
- Se actualiza **al cerrar cada iteración**, en el mismo commit que el código, junto con el `CHANGELOG.md` y la bitácora del plan.
- Estados: ✅ Cerrada · 🔶 En curso · ⏳ Pendiente · ⏸️ En pausa.

## Resumen

| # | Iteración | Estado | Inicio | Fin estimada | Cierre | Versión |
|---|---|---|---|---|---|---|
| 0 | Diagnóstico | ✅ | 2026-12-01 | — | 2026-12-09 | — |
| 1 | Servidor funcionando + Git | ✅ | 2026-12-09 | — | 2026-12-09 | 0.1.0 |
| 2 | API CRUD en memoria | ✅ | 2026-12-09 | — | 2026-12-09 | 0.2.0 |
| 3 | Validaciones y errores | ✅ | 2026-12-09 | — | 2026-12-09 | 0.3.0 |
| 4 | Arquitectura MVC | ✅ | 2026-12-15 | — | 2026-12-15 | 0.4.0 |
| 5A | Diseño UI | ✅ | 2026-12-05 | — | 2026-12-15 | — |
| 5B | Frontend | ✅ | 2026-12-15 | — | 2026-12-19 | 0.5.0 |
| 6 | Base de datos | ✅ | 2026-12-19 | — | 2026-12-19 | 0.6.0 |
| 7 | Autenticación y seguridad | ✅ | 2026-12-19 | — | 2026-12-19 | 0.7.0 |
| 8 | Pruebas automáticas | ✅ | 2026-12-19 | — | 2026-12-19 | 0.8.0 |
| 11 | Pomodoro | ✅ | 2026-12-21 | Por definir (PA-06) | 2026-12-28 | 0.9.0 |
| 10 | Cierre y documentación | ⏳ | — | Por definir (PA-06) | — | 0.10.0 |
| 9 | Producción en Hostinger | 🔄 Preparada en local; falta subir | 2026-12-21 | Por definir (PA-06) | — | 1.0.0 |

**Avance:** 11 de 12 iteraciones cerradas (0 a 4, 5A, 5B, 6, 7, 8 y 11). Sigue la 10.

**Orden decidido por Eduar el 2026-12-21:** 11 → 10 → 9. La tabla sigue ese orden. El pomodoro, que estaba planeado como «versión 1.1» después de publicar, pasa a ser la iteración 11 y lleva la versión 0.9.0; la 1.0.0 queda para el día en que se publique.

Las versiones futuras son una propuesta: una versión MENOR por iteración (SemVer) y la 1.0.0 al salir a producción.

---

## ✅ Iteración 0 — Diagnóstico

**Objetivo:** entender por qué el navegador no mostraba la respuesta del servidor.

**Hecho**
- Causa encontrada: el **puerto 3000 estaba ocupado**. En Express 5, `app.listen` llama a su función de aviso también cuando falla, así que se imprimía "Servidor funcionando" y el proceso terminaba en silencio. Comprobado ocupando el puerto a propósito.
- Informe de análisis de la documentación (errores técnicos y brechas con los estándares).

**Criterio de salida:** ✅ se identificó la causa.

---

## ✅ Iteración 1 — Servidor funcionando + Git

**Objetivo:** que el servidor arranque bien, avise cuando no puede y quede versionado en GitHub.

**Requisitos:** RNF-03, RNF-12, RNF-14.

**Hecho**
- `src/server.js` revisa el error de `listen` y explica `EADDRINUSE`; el puerto sale de `PORT`.
- `src/app.js` separado de `server.js`; ES Modules (ADR-001).
- Scripts `dev` (`node --watch`), `start` y `test` (`node --test`).
- `git init` en `main`, `core.ignorecase false`; `.gitignore`, `.gitattributes` y `.env.example`.
- `README.md`, `CHANGELOG.md` y `CLAUDE.md`.
- Documentación adaptada al estándar de Shonna: nombres, encabezados, criterios de aceptación, ADR-001 a ADR-009, `api.md` y `despliegues.md`.
- Repositorio público: github.com/Eduar1981/task-manager-web.

**Criterio de salida:** ✅ `localhost:3000` responde; el primer commit está en GitHub.

---

## ✅ Iteración 2 — API CRUD en memoria

**Objetivo:** el CRUD de tareas con Express, con los datos en un arreglo.

**Requisitos:** RF-10 a RF-19.
**Decisiones:** ADR-010 (eliminación lógica), ADR-011 (API según el estándar), ADR-012 (solo `log_accesos`).

**Hecho**
- `GET/POST /api/v1/tareas` y `GET/PATCH/DELETE /api/v1/tareas/{uuid}`, más `GET /api/v1/salud`.
- Paginación (20 por defecto, máximo 100), filtro `completada`, orden de RF-18.
- Regla de propiedad (usuario fijo de desarrollo) y eliminación lógica desde el principio.
- Helpers `respuestas.js` y `fechas.js`; límite de 1 MB; colección `docs/api.http`.

**Criterio de salida:** ✅ cada ruta probada con curl (25 pruebas). **Verificada por Eduar el 2026-12-10** (repaso: 13 pruebas en Git Bash, todas correctas).

---

## ✅ Iteración 3 — Validaciones y errores

**Objetivo:** que ningún dato inválido entre y que ningún error muestre detalles técnicos.

**Requisitos:** RF-20 a RF-24, RNF-07; fechas de ADR-013.
**Decisiones:** ADR-013 (fecha de inicio, fecha fin estimada, cierre real), ADR-014 (token CSRF, se implementa en la iteración 7). PA-12 resuelta por el estándar: contraseña de 8 a 72 caracteres.

**Hecho**
- `src/validators/tarea.validator.js`: título de 1 a 150, descripción hasta 1000, prioridad permitida, fechas reales `AAAA-MM-DD`, fin ≥ inicio, `completada` booleano, cuerpo debe ser un objeto. Errores por campo con un mensaje que explica cómo corregir.
- `src/middlewares/validar.js`, `exigir-json.js` (415), `no-encontrado.js` (404 y 405 con la cabecera `Allow`) y `manejar-errores.js` (400 por JSON mal formado, 413, 500 genérico).
- `src/helpers/registrar-error.js`: detalle técnico en `storage/logs/errores-AAAA-MM-DD.log` (fuera de git).
- Tareas con `fecha_inicio` (obligatoria, por defecto hoy), `fecha_fin_estimada`, `completada_en` (cierre real) y `vencida` (calculado).
- Sin la cabecera `X-Powered-By`.

**Criterio de salida:** ✅ 59 comprobaciones automáticas con curl en verde, más la prueba del error 500 (mensaje genérico al usuario, stack solo en el log).

---

## ✅ Iteración 4 — Arquitectura MVC

**Objetivo:** reorganizar sin cambiar el comportamiento. La lección: cambiar la estructura sin romper nada.

**Requisitos:** RNF-11.

**Hecho**
- [x] `src/models/tarea.model.js`: el arreglo en memoria y las funciones `listar`, `buscar`, `crear`, `actualizar` e `inactivar` (las únicas que tocan los datos). `async` desde ya y devuelven copias, como haría MySQL.
- [x] `src/controllers/tareas.controller.js`: leer la petición, llamar al modelo y responder.
- [x] `src/routes/tareas.routes.js`: solo método + URL + middlewares + controlador.
- [x] `src/config/env.js`: leer y validar `PORT` y `NODE_ENV` (las variables de BD se agregan en la iteración 6).
- [x] Actualizar SDD §3 (1.6), README y CLAUDE.md.

**Criterio de salida:** ✅ la API responde igual. Como las 59 comprobaciones con curl de la iteración 3 no quedaron guardadas en el repositorio, se usó una **comparación antes/después** de 48 peticiones con los mismos casos (estado, cabeceras y cuerpo idénticos). Pasarlas a `npm test` sigue siendo tarea de la iteración 8. **Verificada por Eduar el 2026-12-15:** servidor arrancando con `npm run dev`, `/salud` en 0.4.0, CRUD correcto y `PORT=abc` detenido con el mensaje claro.

---

## ✅ Iteración 5A — Diseño UI (adelantada)

**Objetivo:** aprobar la guía de diseño, los wireframes y los mockups de P-01 a P-08.

**Requisitos:** RNF-15, RNF-16; RF-36 (diseño del buscador y el orden).

**Hecho**
- Guía de diseño 1.6: identidad, paleta cálida con acento terracota `#B23A1E` (G-02), logo "T con check" (G-08), "por Shonna Tech" (G-04), error carmesí con papelera (G-07), tokens y componentes. Contrastes WCAG verificados.
- Wireframes y mockups **móviles** de P-01 a P-08 aprobados (lienzo de diseño de Claude).

- 2026-12-15: mockups de **escritorio** de P-01 a P-03 (P-03 como tabla); mockups P-03, P-05 y P-06 ajustados a ADR-013; PA-03 (tabla desde 1024 px), PA-10 (distinguir por forma) y G-01 ("Tareas") decididas por Eduar. Guía 1.7.
- 2026-12-15: Eduar **aprobó** los mockups de escritorio y los ajustes de ADR-013, aprobó **Inter local** (G-03) y decidió cumplir el estándar en **PA-14**: buscador y orden por columna. SRS 1.5 (RF-25, RF-26, RF-36), SDD 1.7, `api.md` 1.3. Mockups de P-03 (móvil y escritorio) con buscador y orden, y P-04 "Sin resultados de la búsqueda".

**Pendiente**
- [x] Aprobar los mockups de escritorio y los ajustes de ADR-013.
- [x] G-03: Inter alojada localmente.
- [x] PA-14: buscador y orden por columna según el estándar.
- [x] Revisar el buscador y el orden en los mockups de P-03 y P-04 (aprobado por Eduar).
- Prototipo navegable: no se hizo (era opcional).

**Criterio de salida:** guía y mockups (móvil y escritorio) aprobados.

---

## ✅ Iteración 5B — Frontend

**Objetivo:** la interfaz real, igual a los mockups, consumiendo la API con Fetch.

**Requisitos:** RF-25, RF-26, RF-30 a RF-34, RF-36, RNF-09, RNF-10, RNF-15 a RNF-18.

**Hecho**
- [x] **API primero:** `buscar`, `orden` y `dir` en `GET /api/v1/tareas` (validador con lista blanca, modelo en memoria) (RF-25, RF-26). Foto antes/después 48/48 y 20 comprobaciones nuevas correctas (2026-12-15).
- [x] Lista P-03/P-04 con buscador, filtros, orden, paginación, estados y la URL como memoria (RF-31, RF-33, RF-36), 2026-12-15.
- [x] Páginas de error P-08: 404 y 500 en `public/errores/` (sin JavaScript); aviso "Sin conexión" dentro de la app que recarga la lista al volver el internet, y página "Sin conexión" con Service Worker al abrir o recargar sin red (ADR-017). Una ruta de la API inexistente abierta en el navegador muestra la 404 (ADR-016). 24 comprobaciones del servidor correctas (2026-12-17).
- [x] `css/tokens.css` (copiado de la guía §6) y `css/estilos.css`, sin colores sueltos.
- [x] Recursos locales: Inter `.woff2`, iconos Lucide SVG (en línea), `logo.svg`, Alpine **versión CSP** en `vendor/` (ADR-008).
- [x] `js/api.js` (lee `ok`, `mensaje`, `datos` y `errores`) y los componentes `tareas.js`, `formulario-tarea.js` y `avisos.js` (antes `toast.js`) con `Alpine.data()` y `Alpine.store()` (ADR-009), 2026-12-15.
- [x] Crear, editar, completar y eliminar desde la lista: modales P-05 y P-06, confirmación al eliminar, menú ⋮, avisos P-07 y borrador automático (RF-30, RF-32, RF-34). 38 comprobaciones de punta a punta correctas (2026-12-15).
- [x] Formulario P-05 con los límites del validador (`maxlength` 150 y 1000; `min` de la fecha fin = fecha de inicio) y validación en tiempo real, 2026-12-15.
- [x] `express.static` y `helmet` con su CSP; **ADR-015** (Alpine CSP).
- [x] Checklist de accesibilidad de la guía §8 (verificado en la interfaz real) y Lighthouse: accesibilidad, buenas prácticas y SEO **100**; rendimiento 100 en escritorio y 87–90 en móvil (2026-12-19).

**Trasladado** (depende del inicio de sesión o del despliegue)
- `login.html` y `registro.html` (P-01, P-02), `auth.js`, que un 401 lleve a `login.html` (RF-35) y las páginas 401 y 403 → **iteración 7**.
- Página 503 de mantenimiento → **iteración 9**.

**Criterio de salida:** ✅ crear, editar, completar y eliminar tareas desde la interfaz, igual a los mockups. **Verificada por Eduar el 2026-12-19:** lista, crear, editar, completar y eliminar en escritorio y como iPhone 16; scroll horizontal con letra grande corregido; páginas 404 y sin conexión; prueba solo con teclado; Lighthouse en incógnito 100 / 100 / 100 / 100.

---

## ✅ Iteración 6 — Base de datos

**Objetivo:** que las tareas sobrevivan al reinicio del servidor.

**Requisitos:** RNF-02, RNF-03, RNF-12; SDD §4.

**Inicio:** 2026-12-19. **Cierre:** 2026-12-19. **Versión:** 0.6.0.

**Hecho**
- [x] `database/schema.sql` con `usuarios`, `tareas` y `log_accesos` (SDD §4.3), más el usuario de prueba id 1 hasta la etapa 7.
- [x] `database/usuario-app.sql`: usuario `task_manager` con permisos mínimos (sin `DELETE` en producción, sin `DROP` ni `ALTER`).
- [x] `mysql2` y `process.loadEnvFile()` en lugar de `dotenv` (ADR-018); `config/env.js` (variables de BD, rechaza `root`) y `config/db.js` (pool con `time_zone = '-05:00'`).
- [x] `tarea.model.js` con SQL preparado: `WHERE uuid = ? AND usuario_id = ? AND estado = 'activo'`, sin `SELECT *`; orden por lista blanca; `LIKE` con comodines escapados.
- [x] `manejarErrores`: `ER_DUP_ENTRY` → 409; base no disponible → 503.
- [x] `GET /salud` verifica la BD (503 si no responde); `server.js` avisa al arrancar qué corregir.
- [x] BD de pruebas `task_manager_test` (las pruebas la usan con `DB_NAME=task_manager_test`).

**Verificado (2026-12-19, contra `task_manager_test`):** foto de la API con 48 peticiones idéntica a la de memoria (solo cambia la versión de `/salud`); buscar 20/20; textos dañados 7/7; páginas de error 24/24; flujo en el navegador 38/38; teclado 24/24; 37 comprobaciones nuevas de la base (inyección SQL guardada como texto, `%` `_` `\` escapados, búsqueda sin tildes ni mayúsculas, hora de Colombia, completar y reabrir, eliminación lógica, tareas ajenas, otro proceso lee lo guardado, paginación, permisos); **reinicio real del servidor: las 5 tareas siguen idénticas.**

**Aprendido:** en el equipo de Eduar hay dos servidores: MySQL 5.7 (MAMP) en el 3306 y MariaDB 10.11 en el 3307. El "usuario o contraseña incorrectos" era por conectarse al servidor equivocado; su `.env` usa `DB_PORT=3307`.

**Criterio de salida:** las tareas persisten tras reiniciar; las 59 comprobaciones siguen en verde. ✅ **Cumplido:** las tareas siguen idénticas tras reiniciar el servidor, y todas las comprobaciones anteriores pasan (foto 48, buscar 20, dañados 7, errores 24, flujo 38, teclado 24), más 37 nuevas de la base.

**Pendiente para otras iteraciones:** en la 7, el usuario sale de la sesión en lugar de `USUARIO_DEMO_ID = 1` y se usa `log_accesos`; en la 8, las pruebas automáticas vacían `task_manager_test` antes de cada archivo; en la 9, la base y su usuario se crean en hPanel con los mismos permisos mínimos.

---

## ✅ Iteración 7 — Autenticación y seguridad

**Objetivo:** cuentas de usuario, y que cada usuario solo vea y modifique sus tareas.

**Requisitos:** RF-01 a RF-08, RF-35, RNF-01, RNF-04, RNF-06, RNF-19, RNF-20.
**Decisiones:** ADR-004 (JWT en cookie), ADR-012 (`log_accesos`), ADR-014 (CSRF).

**Inicio:** 2026-12-19. **Cierre:** 2026-12-19. **Versión:** 0.7.0.

**Hecho**
- [x] `auth.validator.js`: nombre de 2 a 100 letras, correo en minúsculas (máx. 150) y contraseña de 8 caracteres a 72 bytes.
- [x] Registro, login, logout y `/me`; `bcrypt` con costo 12; mismo mensaje y mismo tiempo en el login fallido (hash ficticio).
- [x] JWT en cookie `HttpOnly; SameSite=Strict` (`Secure` en producción); la cookie y el token vencen juntos (`JWT_EXPIRES_IN`, 2 h).
- [x] Middleware `autenticar`: el usuario sale de la sesión; `USUARIO_DEMO_ID` eliminado.
- [x] Token CSRF (ADR-014) firmado y atado al usuario: cookie `csrf_token`, cabecera `X-CSRF-Token`, `verificarCsrf` y `CSRF_SECRET`.
- [x] `express-rate-limit` (decidido por Eduar): login 5 fallidos cada 15 min por IP + correo; registro 5 cuentas por hora por IP; 429 con `Retry-After`. `trust proxy` en producción.
- [x] `log_accesos` con los 6 eventos, IP y navegador; nunca la contraseña.
- [x] RF-35: `paginas-privadas.js` revisa la sesión en el servidor antes de entregar `index.html`.
- [x] `login.html` y `registro.html` según los mockups (móvil y escritorio), validación en tiempo real, registro que entra solo, nombre y "Cerrar sesión" en la cabecera, páginas 401 y 403. Un 401 lleva a la página 401, que explica qué pasó (SDD 1.14).
- [x] Borrador del formulario por usuario; se borra al cerrar sesión.
- [x] Las tareas del usuario de prueba pasan a la cuenta de Eduar (`pasar-tareas-de-prueba.sql`; no había ninguna en la base real) y el usuario de prueba queda inactivo.
- [x] *(Refinamiento pedido por Eduar)* Saludo según la hora al iniciar sesión: "Hola, Eduar, buenas noches.".

**Aprendido:** una protección también afecta las pruebas: después de crear 5 cuentas en una hora, el registro responde 429; el contador vive en la memoria del servidor y se reinicia con él.

**Criterio de salida:** dos usuarios no pueden ver ni modificar las tareas del otro. ✅ **Cumplido:** con dos cuentas, la tarea de una responde 404 a la otra al leerla, cambiarla o eliminarla, y su lista no la muestra. Comprobaciones: cuentas y sesión 59, protecciones 47, interfaz 69, saludo 7; flujo 38 y teclado 24 adaptados para entrar con una cuenta.

**Pendiente para otras iteraciones:** en la 8, las comprobaciones de la etapa 7 pasan a `tests/auth.test.js` con `node:test` + `supertest` (y las de la etapa 6 deben iniciar sesión primero); en la 9, `JWT_SECRET` y `CSRF_SECRET` nuevos en hPanel (nunca los de desarrollo), `NODE_ENV=production` para la cookie `Secure` y `trust proxy`.

---

## ✅ Iteración 8 — Pruebas automáticas

**Objetivo:** `npm test` en verde, sin depender de pruebas manuales.

**Requisitos:** RNF-13; criterios de aceptación de `02-srs.md`.

**Inicio:** 2026-12-19. **Cierre:** 2026-12-19. **Versión:** 0.8.0.

**Hecho**
- [x] `supertest` ^7.3 (solo desarrollo); seis archivos en `tests/` con `node:test` y un apoyo común (`tests/ayudas/preparar.js`) que fuerza la base de pruebas.
- [x] Las comprobaciones sueltas de las etapas 2 a 7 pasadas a pruebas automáticas: 149 pruebas, que ahora inician sesión y envían el token CSRF.
- [x] Al menos una prueba por endpoint y por criterio de aceptación de la API (RF-01 a RF-26, RF-35, RN-01 a RN-06). La interfaz (RF-30 a RF-34, RF-36) sigue con pruebas guiadas (SDD §9).
- [x] Las pruebas detectan errores: con la regla de propiedad rota o sin el hash ficticio del login, fallan y dicen qué se rompió.
- [x] `npm audit`: 0 vulnerabilidades (también las de desarrollo).
- [x] 5 corridas seguidas en verde (~20 s cada una).

**Criterio de salida:** `npm test` pasa en verde. ✅ **Cumplido:** 149 de 149, cinco corridas seguidas.

**Aprendido:** los archivos de prueba que comparten una base no pueden correr en paralelo; una prueba de tiempos se mide varias veces y por proporción, no con milisegundos fijos; y una prueba solo vale si falla cuando el código se rompe (se comprobó rompiéndolo a propósito).

**Pendiente para otras iteraciones:** en la 9, correr `npm test` antes de cada subida a producción (estándar de despliegue).

---

## 🔄 Iteración 9 — Producción en Hostinger (preparada en local, versión 1.0.0)

**Objetivo:** la app funcionando en la URL pública con HTTPS.

**Requisitos:** RNF-05, RNF-25, RNF-26, RF-53 a RF-59; SDD §12.2; guía [`despliegue-hostinger.md`](despliegue-hostinger.md).

**Inicio:** 2026-12-21. **En pausa:** del 2026-12-21 al 2026-12-28, por decisión de Eduar. **Retomada:** 2026-12-28. **Versión:** 1.0.0 (2026-12-29, sin etiqueta todavía). **Fin estimada:** la primera subida a Hostinger, por definir.

**Para retomarla:** el 2026-12-21 Eduar eliminó el subdominio `tareas.shonnatech.com`, que había quedado como sitio PHP ("Próximamente"); en Hostinger no queda nada de Tareas (el DNS aún apunta al servidor, pero ya no responde). Al retomar se crea desde cero: base de datos MySQL en hPanel + `schema.sql` por phpMyAdmin; Web App de Node (revisar si ofrece Node 24, PA-05) con el subdominio asignado desde ella; luego conectarla a GitHub con las variables de producción.

**Hecho**
- [x] *(Trasladado de la 5B)* Página 503 y modo mantenimiento: `MANTENIMIENTO=true` en las variables de la Web App y reiniciar (5 pruebas nuevas).
- [x] Revisión local antes de publicar (estándar de despliegue §2 y §3): `.env` nunca subido, `npm audit` sin vulnerabilidades, sin CDN ni `localhost`, los 97 `import` coinciden exactamente con el nombre de su archivo (Linux distingue mayúsculas).
- [x] Archivos en minúsculas con guiones (regla del proyecto); `schema.sql` sin el usuario de prueba.
- [x] *(2026-12-28 y 29, preparación para Hostinger)* Registro cerrado por variable (ADR-023); MariaDB 10.11.8 o superior exigida e `innodb_snapshot_isolation = ON`; 409 en los choques de transacciones; demo con cuenta temporal por visitante, su limpieza (ADR-022) y su interfaz; sesión renovada con el uso (ADR-024).
- [x] *(2026-12-29)* Nombre «Enfoque» y logo nuevo (guía 1.21); panel del login con tareas y tiempo.
- [x] *(2026-12-29, revisión final)* Cierre ordenado con SIGTERM; limpieza en pausa durante el mantenimiento; `CAMBIA_ESTA_CLAVE` corregido; prueba de la caché del Service Worker; ensayo de producción en un clon limpio (`npm ci --omit=dev`, `NODE_ENV=production` contra `task_manager_test`); `npm audit` sin vulnerabilidades; historial desde `9201ad6` revisado; guía de despliegue con el orden corregido del mantenimiento; versión 1.0.0. `npm test`: 537 de 537.

**Pendiente**
- [ ] PA-05: confirmar que la Web App ofrece Node.js 24.
- [ ] BD de producción y `schema.sql`; Web App conectada al repositorio; variables de producción (secretos nuevos).
- [ ] Subdominio `enfoque.shonnatech.com` y SSL (`trust proxy` ya se activa solo con `NODE_ENV=production`).
- [ ] Cron de depuración de `log_accesos` (12 meses): **pendiente, falta el script** (SDD PA-16).
- [ ] Permisos del usuario de la base en Hostinger (DELETE solo si se enciende la demo).
- [ ] Respaldo, registro en `despliegues.md` y etiqueta `v1.0.0` (al desplegar).

**Criterio de salida:** la app funciona en la URL pública.

---

## ⏳ Iteración 10 — Cierre y documentación

**Objetivo:** el repositorio listo como portafolio.

**Pendiente**
- [ ] README completo, con capturas.
- [ ] SRS, SDD y guía en estado "Aprobado" (PA-07).
- [ ] Informe final: tiempo estimado frente al real por iteración (con las fechas de este documento).

**Criterio de salida:** repositorio listo como portafolio.

---

## ✅ Iteración 11 — Pomodoro

**Objetivo:** medir el tiempo real dedicado a cada tarea con la técnica pomodoro y llevarlo a la hoja de tiempos.

**Inicio:** 2026-12-21. **Fin estimada:** por definir (PA-06). **Cierre:** 2026-12-28. **Versión:** 0.9.0.

**Origen:** planeada el 2026-12-19 como «versión 1.1» después de publicar. El 2026-12-21 Eduar decidió hacerla ahora, en local, antes de la 10 y la 9, y fijó las reglas:
- el servidor guarda el inicio y calcula la duración en segundos;
- el temporizador se recupera al recargar o al volver a entrar, y un pomodoro vencido se cierra con 25 min, nunca más;
- un JWT vencido no pierde el tiempo;
- un solo pomodoro activo por usuario;
- sin pausa;
- el aviso se ve siempre dentro de la página;
- el CSV va en UTF-8 con BOM y protegido contra fórmulas;
- eliminar una tarea no borra sus tiempos.

**Requisitos:** RF-13 y RF-16 (modificados), RF-40 a RF-49, RN-07 a RN-12, RNF-21 a RNF-23 (SRS 1.6). **Decisiones:** ADR-019, ADR-020.

**Hecho**
- [x] Paso 1 (diseño): ámbito 1.5, SRS 1.6, SDD 1.17, ADR-019 y ADR-020, guía 1.10, plan, y mockups móviles P-09 a P-11 en el lienzo de diseño.
- [x] Mockups móviles **aprobados por Eduar el 2026-12-21**, con 8 correcciones aplicadas:
  - filtros visibles;
  - ciclo «2 de 4 para el descanso largo», que se reinicia después del 4.º y al cambiar el día (RN-12);
  - aviso al completar;
  - 360 × 640 sin tapar la última tarea;
  - notas de P-10;
  - zona horaria de Colombia (RNF-23, SDD §4.5);
  - cierre de vencidos antes del total y la exportación;
  - mockup de escritorio.
- [x] Mockup de escritorio (P-09) **aprobado por Eduar el 2026-12-21**, con el menú ⋮ en el mismo orden que en el celular.

**Pendiente**
- [x] Paso 2 (backend), hecho el 2026-12-22 (216 pruebas en verde):
  - [x] migración `sesiones_pomodoro` con su reversión, y `schema.sql` (verificada en `task_manager_test`, 27 de 27; **aún no aplicada en la base real**);
  - [x] `sesion-pomodoro.model.js` (SDD 1.19), controlador y rutas de iniciar, activo y terminar. El validador del rango pasa al paso 4, que es donde se usa;
  - [x] tiempo invertido en el detalle;
  - [x] cierre del pomodoro al eliminar o completar la tarea, en una transacción;
  - [x] `sesion-pomodoro.test.js`, `pomodoro.test.js` y `zona-horaria.test.js`;
  - [x] `api.md` 1.8 y `api.http`.
- [x] Paso 3 (configuración e interfaz), hecho del 2026-12-24 al 2026-12-26 y **probado por Eduar en el navegador**:
  - [x] configuración del pomodoro en la base, el modelo y la API (ADR-021; commits bf946e2 y 84f3a14; migración aplicada por Eduar en la base real);
  - [x] parte A: «Tomar tiempo», barra, recuperación, aviso al llegar a 0 y cierre de modales con clic por fuera (commit ea992fb);
  - [x] parte B: alarmas, descansos, «Sonido y avisos», aviso del sistema y cuenta regresiva en el título, (commit 3627be2). La alarma en segundo plano la confirmó Eduar en uso real el 2026-12-28: en la base real hay un pomodoro completado de 1500 s ese día.
- [x] Paso 4 (exportación), programado el 2026-12-26 y cerrado el 2026-12-28:
  - [x] `GET /pomodoros` y `/pomodoros/exportar`, validador del rango, `helpers/csv.js` y `helpers/tiempos.js`, con las columnas aprobadas por Eduar (ADR-020 aceptada);
  - [x] modal «Exportar tiempos» (P-11);
  - [x] `exportar.test.js` y `frontend-exportar.test.js` (337 pruebas en verde);
  - [x] comprobado en Chrome y en Excel 16 es-CO;
  - [x] avisos (toasts) arriba, debajo de la cabecera, sin tapar la barra del pomodoro (guía 1.16, elegido por Eduar);
  - [x] commit «agrega: exportación de tiempos y cierre de la versión 0.9.0».
- [x] Cierre: versión 0.9.0 en `package.json` y CHANGELOG, bitácora del plan y esta sección (2026-12-28). `npm test`: 339 de 339.

**Más adelante, si hace falta:** leer las sesiones con un conector propio (API por HTTPS + servidor MCP). Escribir directo en la hoja de tiempos no se recomienda para empezar, porque exige credenciales y permisos.

**Criterio de salida:**
- `npm test` en verde, con las pruebas de RF-40 a RF-47;
- el flujo completo en el navegador igual a los mockups aprobados: iniciar, recargar, dos pestañas, terminar, descanso y exportar;
- un CSV exportado abre en Excel con las tildes bien.

---

## Preguntas abiertas por iteración

| ID | Pregunta | Documento | Antes de la iteración |
|---|---|---|---|
| ~~PA-03, PA-10, PA-14, G-01, G-03~~ | Resueltas por Eduar el 2026-12-15 | `04-guia-diseno.md` | 5A |
| PA-08 | ¿Meta de disponibilidad? | `02-srs.md` | 9 |
| PA-05 | ¿Hostinger ofrece Node.js 24? | `01-ambito.md`, `03-sdd.md` | 9 |
| PA-06 | Fechas fin estimadas de las iteraciones | `01-ambito.md` | Ahora (opcional) |
| PA-07 | ¿Se aprueban el Ámbito, el SRS y el SDD? | `01-ambito.md` | 10 |
