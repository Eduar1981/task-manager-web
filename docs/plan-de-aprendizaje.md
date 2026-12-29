# Plan de aprendizaje y desarrollo — task-manager-web

**Aprendiz:** Eduar Corrales
**Tecnología:** Node.js + Express
**Frontend:** HTML + CSS + Alpine.js + Fetch
**Entorno:** Windows, VS Code, Git Bash, MySQL/MariaDB local (XAMPP)
**Repositorio (público):** github.com/Eduar1981/task-manager-web
**Producción:** cuenta de hosting en Hostinger (plan confirmado: admite Web Apps Node.js)
**Inicio del plan con Claude:** 5 de diciembre de 2026

---

## 1. Propósito

Aprender a trabajar con Node.js construyendo un proyecto real, `task-manager-web`, y recorrer todo su ciclo de vida:

1. **Entender** cómo funciona Node.js y Express, comparándolo con lo que ya conozco de PHP.
2. **Desarrollar en local**, probar y corregir errores.
3. **Versionar con Git** y publicar el repositorio en GitHub como público.
4. **Desplegar a producción** en Hostinger.

## 2. Reglas de trabajo

- Cada etapa se hace paso a paso. No se pasa a la siguiente sin verificar la actual.
- Primero se explica el concepto, luego se escribe el código (sin copiar a ciegas), se ejecuta y se comprueba.
- Cada concepto nuevo de Node se compara con su equivalente en PHP cuando aplique.
- Al terminar cada etapa se hace un commit en Git y se actualiza el estado en este documento.
- Si algo falla, se comparte el código y la salida de la terminal antes de cambiar nada.

## 3. Diferencias clave Node.js vs PHP (base mental)

| Tema | PHP (XAMPP/Apache) | Node.js + Express |
|---|---|---|
| Quién atiende las peticiones | Apache ejecuta cada script `.php` por petición | La propia aplicación es el servidor (`app.listen`) y queda corriendo |
| Ciclo de vida | El script nace y muere en cada petición | El proceso vive siempre; la memoria se conserva entre peticiones |
| Concurrencia | Un proceso/hilo por petición | Un hilo con *event loop* y operaciones asíncronas |
| Rutas | Archivos/carpetas o un router | Se declaran en código: `app.get('/ruta', ...)` |
| Dependencias | Composer | npm (`package.json`) |
| Cambios en el código | Se ven al recargar el navegador | Hay que reiniciar el proceso (o usar `node --watch`) |

## 4. Ruta de etapas

| # | Etapa | Qué se hace | Verificación (criterio de salida) | Estado |
|---|---|---|---|---|
| 0 | Diagnóstico | Revisar `src/app.js`, `package.json` y la salida de la terminal | Se identifica por qué el navegador no muestra la respuesta | ✅ Completada (2026-12-09) |
| 1 | Servidor funcionando + Git | Corregir `app.listen` con manejo de error, `node --watch`, scripts npm, `git init`, `.gitignore`, crear repo público en GitHub | `http://localhost:3000` responde en el navegador; primer commit visible en GitHub | ✅ Completada (2026-12-09) |
| 2 | API CRUD en memoria | `express.json()`, rutas GET/POST/PATCH/DELETE en `/api/v1/tareas` (estándar de APIs, ADR-011), parámetros, paginación y códigos de estado | Cada ruta probada con Thunder Client/Postman, curl o `docs/api.http` | ✅ Completada (2026-12-09) |
| 3 | Validaciones y errores | Validar entradas, respuestas 400/404, middleware de errores centralizado | Datos inválidos devuelven el error correcto sin tumbar el servidor | ✅ Completada (2026-12-09) |
| 4 | Arquitectura MVC | Separar `routes/`, `controllers/`, `models/`, `middlewares/`, `config/` | Todo sigue funcionando igual tras reorganizar | ✅ Completada (2026-12-15) |
| 5A | Diseño UI | Aprobar la guía de diseño (`04-guia-diseno.md`), wireframes y mockups de las pantallas P-01 a P-08 | Guía y mockups aprobados | ✅ Completada (2026-12-15): guía, wireframes y mockups móviles (2026-12-09); escritorio de P-01 a P-04 con buscador y orden (2026-12-15) |
| 5B | Frontend | HTML + CSS (tokens) + Alpine.js servidos con `express.static`; Fetch con async/await; Alpine compatible con la CSP de `helmet` | Crear, editar, completar y borrar tareas desde la interfaz, igual a los mockups | ✅ Cerrada (2026-12-19), versión 0.5.0 |
| 6 | Base de datos | MySQL/MariaDB con `mysql2`, consultas preparadas, variables de entorno (`.env`) | Las tareas persisten tras reiniciar el servidor | ✅ Cerrada (2026-12-19), versión 0.6.0 |
| 7 | Autenticación y seguridad | Registro/login, `bcrypt`, JWT en cookie httpOnly, rutas protegidas, cabeceras de seguridad | Cada usuario solo ve y modifica sus tareas | ✅ Cerrada (2026-12-19), versión 0.7.0 |
| 8 | Pruebas | Pruebas automáticas con `node:test` + `supertest` | `npm test` pasa en verde | ✅ Cerrada (2026-12-19), versión 0.8.0 |
| 9 | Producción en Hostinger | BD de producción, Web App Node.js desde GitHub, variables de entorno, dominio/subdominio con SSL | La app funciona en la URL pública | 🔄 Retomada el 2026-12-28; versión 1.0.0 lista en local (2026-12-29), falta subir |
| 10 | Cierre y documentación | README completo, capturas, actualización de SRS/SDD, informe final | Repositorio listo como portafolio | Pendiente (después de la 11) |
| 11 | Pomodoro | Pomodoro por tarea: tabla `sesiones_pomodoro`, tiempo medido por el servidor, un solo activo por usuario, barra y aviso en la interfaz, tiempo invertido y exportación CSV/JSON | Pruebas de RF-40 a RF-49 en verde y flujo completo en el navegador igual a los mockups P-09 a P-11 | 🔶 En curso desde 2026-12-21 (paso 1: diseño) |

**Orden decidido por Eduar el 2026-12-21:** 11 (pomodoro) → 10 (documentación final, que así ya incluye el pomodoro) → 9 (publicar en Hostinger).

## 5. Documentos del proyecto

Todos en `docs/`, con los nombres del estándar de documentación de Shonna Tech (renombrados el 2026-12-09):

- `01-ambito.md` — Alcance: qué entra y qué no.
- `02-srs.md` — Requisitos funcionales y no funcionales, con criterios de aceptación.
- `03-sdd.md` — Diseño técnico: arquitectura, BD, API, seguridad, despliegue.
- `04-guia-diseno.md` — Guía de estilo UI: identidad, colores, tipografía, componentes, tokens y mockups.
- `iteraciones.md` — **Qué se hizo y qué falta en cada etapa**, con fecha de inicio, fecha fin estimada y fecha de cierre.
- `api.md` — Detalle de cada endpoint.
- `decisiones/` — ADR: una decisión importante por archivo.
- `despliegues.md` — Registro de subidas a producción.
- En la raíz: `README.md`, `CHANGELOG.md` (todo cambio, mejora o refinamiento) y `CLAUDE.md`.

Las preguntas pendientes de decisión (PA-xx) están al final de cada documento.

## 6. Producción en Hostinger

Confirmado (5 dic 2026): el plan de Hostinger de Eduar admite aplicaciones Node.js. Se desplegará como **Web App** desde hPanel, conectada al repositorio de GitHub. Los pasos están en `03-sdd.md`, sección 12.2.

## 7. Bitácora de avance

| Fecha | Etapa | Resultado |
|---|---|---|
| 2026-11-13 | Inicio (con ChatGPT) | Se definió el proyecto To-Do con Node.js y Express |
| 2026-12-01 | Entorno | Node v24.21.0, npm 11.19.0, Git 2.55.0, Express 5.3.0 instalado; servidor imprime mensaje pero el navegador no muestra respuesta |
| 2026-12-05 | Plan | Se retoma con Claude; se crean Plan, Ámbito, SRS y SDD |
| 2026-12-05 | Decisiones | Frontend con Alpine.js + Fetch (sin HTMX en v1); plan de Hostinger confirmado; se crea la Guía de diseño |
| 2026-12-09 | 5A (adelantada) | Documentación copiada a `docs/fuentes/`; wireframes móviles P-01 a P-08 aprobados; base de color cálida aprobada; acento terracota `#B23A1E` (G-02) y logo "T con check" aprobados; G-04 ("por Shonna Tech") y G-07 (error carmesí `#BE123C` + papelera) aprobados. Guía de diseño completa |
| 2026-12-09 | 0 | **Diagnóstico resuelto.** El código respondía bien; el problema era el **puerto 3000 ocupado**. En Express 5, `app.listen` llama a su función de aviso también cuando falla, así que se imprimía "Servidor funcionando" y el proceso terminaba en silencio. Comprobado ocupando el puerto a propósito |
| 2026-12-09 | 1 (local) | `server.js` revisa el error de `listen` y explica la causa; `app.js` separado de `server.js`; ES Modules; scripts `dev`/`start`/`test`; puerto desde `PORT`; `git init` en `main` con `.gitignore`, `.gitattributes` y `.env.example`; README, CHANGELOG y CLAUDE.md. Falta el repo en GitHub |
| 2026-12-09 | Documentación | Documentos renombrados y adaptados al estándar de documentación (encabezados, control de versiones, criterios de aceptación, RN, matriz de permisos, Mermaid, ADR-001 a 009, `api.md`, `despliegues.md`, preguntas abiertas). Corregidos en el SDD: script `test` (fallaba en Node 24) y `trust proxy` para Hostinger. Detalle en `CHANGELOG.md` |
| 2026-12-09 | 1 | ✅ **Etapa 1 cerrada.** Repositorio público creado y primer push de `main` (4 commits) a github.com/Eduar1981/task-manager-web. Antes de subir se revisó que no hubiera `.env` ni secretos en los archivos versionados |
| 2026-12-09 | Decisiones | PA-01: eliminación lógica sin restaurar (ADR-010). PA-02: API según el estándar de Shonna (ADR-011). PA-04: solo `log_accesos` (ADR-012) |
| 2026-12-09 | 2 | ✅ **API de tareas en memoria** en `/api/v1/tareas`: listar (paginado y filtrado), ver, crear, editar, completar y eliminar (lógico). Helpers de respuesta y fechas; regla de propiedad con un usuario fijo de desarrollo. 25 pruebas con curl correctas. **Concepto clave:** el arreglo en memoria sobrevive entre peticiones porque el proceso de Node no muere (en PHP se perdería), pero se borra al reiniciar el servidor; por eso la etapa 6 lo cambia por MySQL. Pendiente para la etapa 3: JSON mal formado, rutas inexistentes y validación completa |
| 2026-12-09 | 5A | Mockups móviles P-01 a P-08 aprobados: terracota, logo "T", error carmesí con papelera y "por Shonna Tech" (guía 1.5) |
| 2026-12-09 | Decisiones | PA-11: fecha de inicio obligatoria, fecha fin estimada y cierre real al completar (ADR-013). PA-13: token CSRF (ADR-014). PA-12: contraseña de 8 a 72 caracteres (estándar de backend) |
| 2026-12-09 | 3 | ✅ **Validaciones y errores:** validador de tareas, middlewares `validar`, `exigirJson` (415), `noEncontrado` (404/405) y `manejarErrores` (400/413/500 sin detalles técnicos), log de errores en `storage/logs/`. Fechas nuevas (ADR-013). 59 comprobaciones con curl en verde, más la prueba del error 500. **Concepto clave:** un middleware de errores en Express se reconoce porque recibe 4 parámetros `(error, req, res, next)` y va al final; en Express 5 los errores de rutas `async` llegan solos (en PHP sería un `try/catch` global o `set_exception_handler`). Se crea `iteraciones.md` |
| 2026-12-10 | 2 | ✅ **Etapa 2 verificada por Eduar** en el repaso: 13 pruebas en Git Bash correctas (CRUD, propiedad, 404 igual, eliminación lógica, paginación y borrado de la memoria al reiniciar). Hallazgo: `npm run dev` se reiniciaba solo con el primer POST porque `node --watch` vigila también `node_modules` (`iconv-lite` se carga al leer el primer cuerpo); se cambió a `node --watch-path=src` |
| 2026-12-15 | 4 | ✅ **Arquitectura MVC:** `tareas.routes.js` dividido en rutas (mapa de URLs), controlador (petición → modelo → respuesta) y modelo (único que toca los datos); `config/env.js` valida `PORT` y `NODE_ENV` y detiene el arranque con un mensaje claro. 48 peticiones respondieron idéntico antes y después. **Concepto clave:** separar responsabilidades para que un cambio toque un solo archivo; el modelo es `async` desde ya, así en la etapa 6 se cambia el arreglo por MySQL sin tocar el controlador (en PHP: `TareaController` + `TareaModel` con PDO) |
| 2026-12-15 | 5A | Mockups de escritorio P-01 a P-03 (lista como **tabla desde 1024 px**, PA-03) y ajustes de fechas de ADR-013 en P-03, P-05 y P-06. PA-10 (Media y Vencida se distinguen por forma) y G-01 ("Tareas") decididas. **Concepto clave:** se diseña antes de programar porque cambiar un dibujo cuesta minutos y cambiar código cuesta horas; el mockup es el plano que la 5B copia. Eduar aprobó los mockups y Inter local (G-03), y decidió agregar **buscador y orden** (PA-14 → SRS 1.5, RF-25, RF-26, RF-36). **Concepto clave 2:** un cambio de alcance se escribe primero en los requisitos (SRS), luego en el diseño (SDD, API) y al final en el código; así nadie programa algo que no está acordado |
| 2026-12-15 | 5A | ✅ **Diseño UI cerrado:** guía 1.7 y mockups de móvil y escritorio aprobados, con buscador y orden (P-03, P-04). Sigue la 5B (frontend), que empieza agregando `buscar`, `orden` y `dir` a la API |
| 2026-12-15 | 5B | Inicio. API con `buscar`, `orden` y `dir` (RF-25, RF-26) en memoria. **Concepto clave:** lista blanca: lo que el cliente elige (la columna de orden) nunca se pega en la consulta; solo se aceptan valores conocidos. Foto 48/48 y 20 comprobaciones correctas |
| 2026-12-15 | 5B | Interfaz: lista con buscador, filtros, orden y paginación (`helmet` + Alpine CSP, ADR-015), y luego crear, editar, completar y eliminar con modales `<dialog>`, menú ⋮, avisos y borrador automático. **Concepto clave:** el navegador habla con la API por `fetch` (POST, PATCH, DELETE) y recibe JSON; la página no se recarga, Alpine actualiza solo lo que cambió (en PHP: el formulario se envía, el servidor redirige y vuelve a dibujar toda la página). 38 comprobaciones de punta a punta correctas |
| 2026-12-17 | 5B | Páginas de error (P-08): 404 y 500 para el navegador, JSON para la API, y aviso "Sin conexión". **Concepto clave:** el orden de los `app.use`: Express prueba cada middleware de arriba abajo, y el último, sin ruta, atiende lo que nadie atendió (en PHP: el `ErrorDocument 404` de Apache o la ruta "por defecto" del enrutador). Un mismo error se responde distinto según quién pregunta: una persona recibe una página; un programa (`fetch`), JSON; se distingue por la cabecera `Accept` (ADR-016). **Concepto clave 2:** el Service Worker, un JavaScript que el navegador instala aparte y que se pone en medio de cada petición; guarda la página "Sin conexión" y la muestra cuando la red falla (ADR-017). En PHP no hay equivalente: es del navegador, no del servidor |
| 2026-12-19 | 5B | Accesibilidad y Lighthouse: checklist de la guía §8 medido en la interfaz real (contraste, nombres, etiquetas, áreas de 44 px) y prueba solo con teclado (24 comprobaciones). Se corrigieron áreas táctiles, el foco perdido al cerrar modales y un borrador con errores ocultos. Lighthouse: accesibilidad, buenas prácticas y SEO 100. **Concepto clave:** medir antes de optimizar: el *profiler* mostró que lo lento era crear un `Intl.DateTimeFormat` en cada fecha, no lo que se sospechaba; y un cambio que no mejora la medición se revierte. **Concepto clave 2:** compresión gzip (`compression`, en PHP `mod_deflate`) y `modulepreload` para descargar los módulos en paralelo |
| 2026-12-19 | 5B | ✅ **Frontend cerrado (versión 0.5.0):** la interfaz real igual a los mockups: lista con buscador, filtros, orden y paginación; crear, editar, completar y eliminar con modales, menú ⋮, avisos y borrador; páginas de error y sin conexión; accesible y con Lighthouse 100 (medido por Eduar en incógnito). Login, registro y páginas 401/403 pasan a la etapa 7. Sigue la etapa 6: MySQL en lugar del arreglo en memoria |
| 2026-12-19 | 6 | MySQL/MariaDB: `schema.sql`, usuario `task_manager` con permisos mínimos, pool de `mysql2` y el modelo reescrito con consultas preparadas; el controlador no cambió. **Concepto clave:** la consulta preparada (`pool.execute(sql, [valores])`, en PHP `$pdo->prepare()` + `execute()`): el SQL y los datos viajan por separado, así un título con `'; DROP TABLE` se guarda como texto. El `?` solo sirve para valores: columnas y `ASC/DESC` salen de una lista blanca. **Concepto clave 2:** el *pool*: en PHP cada petición abre y cierra su conexión porque el script muere; en Node el servidor sigue vivo y reutiliza 10 conexiones abiertas. **Concepto clave 3:** "usuario o contraseña incorrectos" también sale al conectarse al servidor equivocado: en el equipo había MySQL 5.7 (MAMP) en el 3306 y MariaDB en el 3307 |
| 2026-12-19 | 6 | ✅ **Base de datos cerrada (versión 0.6.0):** las tareas sobreviven al reinicio del servidor. Todas las comprobaciones anteriores siguen en verde contra `task_manager_test`, más 37 nuevas (inyección, comodines, tildes, hora de Colombia, tareas ajenas, permisos). `.env` con `process.loadEnvFile()` (ADR-018). Sigue la etapa 7: registro, login y cada usuario con sus tareas |
| 2026-12-19 | 7 | Cuentas y sesión: `bcrypt` (en PHP `password_hash` / `password_verify`), JWT en una cookie `HttpOnly`, token CSRF, límite de intentos y `log_accesos`. **Concepto clave:** en PHP la sesión vive en el servidor (`$_SESSION` + la cookie `PHPSESSID`); con JWT el servidor no guarda nada: la cookie lleva el uuid firmado y cada petición se verifica con la firma. **Concepto clave 2:** `express.static` entrega `index.html` sin preguntar; para protegerlo hay que poner un middleware antes (`paginas-privadas.js`), el equivalente al `if (!isset($_SESSION[...])) header("Location: login.php")` al inicio de un `.php`. **Concepto clave 3:** `AUTO_INCREMENT` nunca baja: en 1 prueba que la tabla nunca tuvo filas |
| 2026-12-19 | 7 | ✅ **Autenticación y seguridad cerrada (versión 0.7.0):** registro, login con mensaje y tiempo iguales en el fallo, cierre de sesión, CSRF, límite de intentos y registro de accesos; pantallas de login y registro iguales a los mockups y saludo según la hora. Dos usuarios no ven ni cambian las tareas del otro. Sigue la etapa 8: convertir las comprobaciones en pruebas automáticas (`npm test`) |
| 2026-12-19 | 8 | Pruebas automáticas: `node:test` + `supertest`, 149 pruebas en 6 archivos. **Concepto clave:** es PHPUnit en Node: `describe` ≈ la clase de prueba, `it` ≈ cada método `test…`, `assert.equal` ≈ `assertEquals`, y `tests/ayudas/preparar.js` ≈ el `bootstrap.php`. `supertest` llama a la app sin abrir un puerto, posible porque `app.js` y `server.js` están separados desde la etapa 2. **Concepto clave 2:** una prueba que nunca falla no prueba nada: se rompió el código a propósito (la propiedad de las tareas y el hash ficticio del login) y las pruebas lo detectaron |
| 2026-12-19 | 8 | ✅ **Pruebas automáticas cerradas (versión 0.8.0):** `npm test` en verde cinco veces seguidas, cada criterio de aceptación de la API con su prueba y `npm audit` sin vulnerabilidades. Sigue la etapa 9: producción en Hostinger |
| 2026-12-21 | 9 | Preparación local: modo mantenimiento (página 503), nombres de archivo en minúsculas con guiones y `schema.sql` sin usuario de prueba. **En pausa** por decisión de Eduar: la app sigue en local. El subdominio que había quedado como sitio PHP se eliminó; al retomar se empieza de cero |
| 2026-12-21 | 11 | Inicio del pomodoro, paso 1 (diseño): SRS 1.6, SDD 1.17, ADR-019 y ADR-020, ámbito 1.5, guía 1.10 y mockups móviles P-09 a P-11. **Concepto clave:** ¿dónde vive la verdad? El navegador es un mal reloj (frena los temporizadores de fondo, se pierde al cerrar y el usuario lo puede cambiar); por eso el inicio lo guarda la base y el navegador solo dibuja `fin − ahora`. En PHP sería igual: la lección es de diseño, no de lenguaje. **Concepto clave 2:** una regla como «un solo pomodoro activo» se garantiza en la base (índice único sobre una columna generada), porque revisar antes de insertar deja una ventana en la que dos pestañas pueden colarse (condición de carrera) |
| 2026-12-26 | 11 | Exportación de tiempos (paso 4): CSV para Excel en español y JSON, por rango de días de Colombia, con el modal «Exportar tiempos». **Concepto clave:** un archivo que abre otro programa es una API más: Excel en español separa con `;` y usa coma decimal, necesita el BOM para leer UTF-8 y ejecuta lo que empiece por `=`, `+`, `-` o `@`. En PHP, `fputcsv` no agrega ni el BOM ni el apóstrofo: hay que hacerlo a mano en cualquier lenguaje. Los decimales se redondean con enteros para que la suma cuadre con los segundos exactos |
| 2026-12-28 | 11 | ✅ **Pomodoro cerrado (versión 0.9.0):** iniciar, recuperar, terminar, descansos, alarmas y avisos, configuración por tarea y exportación de tiempos. La alarma en segundo plano, confirmada por Eduar en uso real (pomodoro completado de 1500 s, leído en la base real sin modificarla). Los avisos pasan arriba, debajo de la cabecera, sin tapar la barra del pomodoro (guía 1.16). `npm test` 339 de 339. Sigue la iteración 10 (documentación final) |
