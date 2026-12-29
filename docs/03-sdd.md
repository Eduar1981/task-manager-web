# SDD — Documento de Diseño de Software — task-manager-web

| Versión | Fecha | Estado | Autor |
|---|---|---|---|
| 1.35 | 2026-12-29 | En revisión | Eduar Corrales — Shonna Tech |

**Relacionado con:** `02-srs.md` (qué hace el sistema) y `04-guia-diseno.md` (cómo se ve). Este documento define **cómo** se construye.

## Control de versiones

| Versión | Fecha | Cambios | Requisitos afectados |
|---|---|---|---|
| 1.0 | 2026-12-05 | Versión inicial | — |
| 1.1 | 2026-12-05 | Frontend con Alpine.js + Fetch (§2.4); Alpine y CSP (§6.1); Hostinger confirmado (§12.2); decisiones D-07 a D-09 | RNF-15 a RNF-17 |
| 1.2 | 2026-12-09 | **Correcciones:** el script `test` pasa a `node --test` porque `node --test tests/` falla en Node 24 (§9, §10); se agrega `trust proxy` para producción detrás del proxy de Hostinger (§6, §12.2); la duración de la cookie debe coincidir con `JWT_EXPIRES_IN` (§7). **Precisión:** comportamiento de `app.listen` en Express 5, ya implementado (§8). **Formato del estándar:** encabezado, diagramas en Mermaid, decisiones de datos (§4.4), integraciones externas (§11), decisiones movidas a ADR (§13), trazabilidad RF → tablas → rutas (§14), preguntas abiertas (§15) | RNF-04, RNF-06, RNF-13 |
| 1.3 | 2026-12-09 | Decisiones de Eduar (PA-01, PA-02, PA-04). **Datos:** columnas `uuid` y `estado` en `tareas`, `uuid` en `usuarios`, `actualizado_en` nulo hasta el primer cambio, llave foránea `ON DELETE RESTRICT`, nueva tabla `log_accesos`, decisiones de datos completas (§4). **API** según el estándar: `/api/v1`, formato `{ ok, mensaje, datos }`, `PATCH`, uuid, paginación (§5, ADR-011). **Estructura:** `src/helpers/` y las rutas de la etapa 2 (§3). ADR-010 a ADR-012. Nueva PA-13 (CSRF) | RF-12, RF-15, RF-16, RF-19, RNF-19 |
| 1.4 | 2026-12-09 | **Etapa 3 implementada:** validadores, middlewares de errores, 404/405/415 en JSON y log de errores en `storage/logs/` (§3, §8). **Fechas de la tarea** (ADR-013): `fecha_inicio` obligatoria, `fecha_fin_estimada` (reemplaza a `fecha_limite`), `completada_en`, campo calculado `vencida` (§4, §5). **Token CSRF** (ADR-014, §6, §7). PA-13 resuelta | RF-15, RF-18, RF-23, RN-05, RN-06, RNF-07, RNF-20 |
| 1.5 | 2026-12-10 | **Corrección:** el script `dev` pasa a `node --watch-path=src` porque `node --watch` reiniciaba el servidor con el primer POST al detectar `node_modules` (§2, §10) | — |
| 1.6 | 2026-12-15 | **Etapa 4 implementada:** `tareas.routes.js` dividido en `controllers/tareas.controller.js` y `models/tarea.model.js`; `config/env.js` valida `PORT` y `NODE_ENV`. El modelo es asíncrono desde ya y devuelve copias, para que en la etapa 6 solo cambie el modelo (§2.2, §3) | RNF-11 |
| 1.7 | 2026-12-15 | **Buscar y ordenar** la lista (PA-14, SRS 1.5): parámetros `buscar`, `orden` y `dir` en `GET /api/v1/tareas` (§5), cómo se hacen en SQL sin abrir la puerta a inyección (§5) y nota de rendimiento de la búsqueda (§4.2) | RF-25, RF-26, RF-36 |
| 1.8 | 2026-12-15 | **Etapa 5B, primer paso:** `helmet` con CSP estricta y `express.static` (§3, §6); decisión de §6.1 → **ADR-015** (Alpine versión CSP como módulo ES en `public/vendor/alpine-csp.esm.min.js`); iconos Lucide en línea dentro del HTML en lugar de la carpeta `icons/` (§3) | RNF-15 a RNF-18, RF-31, RF-33, RF-36 |
| 1.9 | 2026-12-15 | **Etapa 5B, segundo paso:** organización del frontend (§2.4, §3): el formulario de crear y editar sale de `tareas.js` a `formulario-tarea.js`; `toast.js` pasa a llamarse `avisos.js` (`Alpine.store('avisos')`); nueva carpeta `js/utilidades/` con `fechas.js` | RF-30, RF-32, RF-34 |
| 1.10 | 2026-12-17 | **Páginas de error (P-08):** las páginas van en `public/errores/` (404 y 500 ahora; 401 y 403 en la etapa 7; 503 con el despliegue). Nuevo middleware `paginas-error.js`: una dirección web que no existe muestra la página 404 y un error del servidor en una ruta web, la 500; la API sigue respondiendo en JSON (§3, §8). "Sin conexión": aviso dentro de la app (`conexion.js`) y página propia servida por un **Service Worker** (`public/sw.js`, ADR-017) al abrir o recargar sin red. Una ruta de la API que no existe muestra la página 404 si la pide el navegador (`Accept: text/html`) y JSON para los programas (ADR-016) | RNF-07, RNF-20 |
| 1.12 | 2026-12-19 | **Etapa 6, base de datos:** `.env` se carga con `process.loadEnvFile()` de Node en lugar de `dotenv` (§1, §7, **ADR-018**); usuario propio de la app `task_manager` con permisos mínimos, sin `DELETE` en producción, creado con `database/usuario-app.sql` (§7); `config/db.js` con pool de `mysql2`; la base caída o mal configurada responde **503** en la API y en `/salud`, y `server.js` avisa al arrancar qué corregir (§8) | RNF-02, RNF-03, RNF-12 |
| 1.13 | 2026-12-19 | **Etapa 7, pasos 1 y 2:** límite de intentos decidido por Eduar: login 5 fallidos cada 15 min por IP + correo (los exitosos no cuentan), registro 5 cuentas creadas por hora por IP (§6); token CSRF atado al usuario (HMAC del uuid + valor aleatorio) y repuesto por `GET /auth/me` si falta (§6); `trust proxy` solo en producción | RNF-06, RNF-19, RNF-20 |
| 1.16 | 2026-12-21 | **Etapa 9, preparación:** modo mantenimiento con la variable `MANTENIMIENTO` (middleware `mantenimiento.js` y página `503.html`, §3, §7, §8, §12.2); los archivos en camelCase pasan a minúsculas con guiones, como pide la regla del proyecto (`registrar-error.js`, `verificar-csrf.js`, `log-acceso.model.js`…, §3); `schema.sql` ya no crea el usuario de prueba | RNF-05, RNF-07 |
| 1.24 | 2026-12-26 | **Iteración 11, paso 4, exportación (por revisar; columnas aprobadas por Eduar el 2026-12-26, ADR-020 aceptada):** `GET /pomodoros` (resumen) y `GET /pomodoros/exportar` (archivo) con su validador del rango (`validarRangoSesiones`, `validarExportar`; un parámetro desconocido es 400, así que no hay forma de pedir los tiempos de otro usuario) (§5). Columnas del CSV `Fecha;Hora de inicio;Hora de fin;Minutos;Horas;Tarea;Estado de la tarea;Resultado`, con **coma decimal**, Minutos con 2 decimales y Horas con 4, redondeados con enteros; la fila de cada sesión sale de `helpers/tiempos.js` y el CSV de `helpers/csv.js`, que protege también los signos con espacios antes (§3, §6). El modelo trae `tarea_completada` para «Estado de la tarea». Modal «Exportar tiempos» (`exportar-tiempos.js` + `utilidades/exportar.js`, §2.4): resumen en vivo, errores en tiempo real con los mismos textos del servidor, descarga con `fetch` + `Blob` y el 401 dentro del modal (`api.js`, opción `avisarSesion`). Pruebas `exportar.test.js` y `frontend-exportar.test.js` (§9). `sw.js` v5 | RF-46, RF-47, RNF-21, RNF-23 |
| 1.25 | 2026-12-28 | **Iteración 9, preparación para Hostinger, paso 1 (ADR-023):** registro cerrado por la variable `REGISTRO_ABIERTO` (si falta: cerrado en producción, abierto en local y en las pruebas). Nuevo middleware `exigir-registro-abierto.js` (403 antes del límite y del validador), nuevo `controllers/configuracion.controller.js` y ruta pública `GET /api/v1/configuracion` (§5); `login.html` y `registro.html` la consultan. §7 con `MANTENIMIENTO` y `REGISTRO_ABIERTO`. Prueba nueva `registro-cerrado.test.js` | RF-53 |
| 1.26 | 2026-12-28 | **Iteración 9, preparación para Hostinger (aprobado por Eduar el 2026-12-28):** la app **exige MariaDB 10.11.8 o superior y no funciona con MySQL** (§1, §4.6, §12). Cada conexión fija `innodb_snapshot_isolation = ON` junto a `time_zone`, para que la local 10.11 (OFF por defecto) se comporte como la 12.3 de Hostinger (ON). Al arrancar, `revisarCompatibilidad()` revisa la versión y la variable y, si no sirven, explica qué pasa y detiene el servidor (§4.6, §8). Regla de las transacciones: primero bloquear, después leer (§4.6). Migración `2026-12-28-cuentas-demo.sql`: `es_demo` y `vence_en` en `usuarios`, que todavía ningún código lee (§4.2) | RNF-25 (nuevo) |
| 1.27 | 2026-12-28 | **Iteración 9, demo, paso 2 (cuenta demo; `task_manager` migrada por Eduar el 2026-12-28):**
- variables `DEMO_ACTIVA` (apagada por defecto), `DEMO_DURACION`, `DEMO_MAXIMO_ACTIVAS` y `DEMO_POR_IP` (§7);
- `config/demo.js` con el nombre, el dominio y el máximo de tareas;
- `usuario.crearDemo()`: la cuenta, sus tareas y sus pomodoros de ejemplo en **una transacción**, la única que escribe `es_demo = 1`;
- `autenticar.js` rechaza una demo vencida con su propio 401;
- el login excluye las demos y el registro rechaza `@demo.invalid`;
- `GET /auth/me` agrega `es_demo` y `vence_en` (§4.2, §5) | RF-54, RN-14 |
| 1.28 | 2026-12-28 | **Iteración 9, demo, paso 3 (solo servidor):**
- `POST /api/v1/auth/demo` con `exigir-demo-activa.js` (403), `exigirTipoJson` (415 aun sin cuerpo) y `limitarDemo` (§5, §6);
- el controlador sigue en la demo vigente (200), rechaza la sesión de una cuenta real (409), cuenta los `demo_creada` de la IP en `log_accesos` (429) y las demos vigentes (503), y crea la demo con `crearDemo()`;
- `iniciarSesion()` acepta la duración: la cookie y el JWT de la demo vencen con `DEMO_DURACION`;
- los datos de ejemplo están en `config/demo.js` (`TAREAS_DE_EJEMPLO`);
- `tareas.controller.crear` aplica las 30 tareas por demo (409);
- `GET /configuracion` agrega `demo_activa`; evento nuevo `demo_creada` (§4.2) | RF-55 a RF-57, RN-15 |
| 1.29 | 2026-12-29 | **Iteración 9, demo, paso 4: borrado de las demos vencidas (ADR-022, decidido por Eduar el 2026-12-29):**
| 1.30 | 2026-12-29 | **Iteración 9, demo, paso 5: interfaz de la demo** (RF-59, guía 1.19). `GET /configuracion` agrega `demo_duracion_segundos` (null con la demo apagada). Nuevos `js/componentes/demo.js` (banda y aviso «La demo terminó») y `js/utilidades/demo.js` (textos y fase, sin DOM); `auth.js` agrega «Probar la demo»; `sesion.js`, «Salir de la demo» con confirmación; `api.js`, el **modo demo** (un 401 abre el aviso en vez de la página 401) y el desfase con el reloj del servidor en `/auth/me` (§2.4). Nuevo `scripts/demo-local.js` (`npm run demo:local`, §10): puerto 3001, demo encendida, registro cerrado y **solo** `task_manager_test`, comprobado con `SELECT DATABASE()` antes de abrir el puerto. `sw.js` v7 | RF-59, RF-53, RF-55 |
| 1.31 | 2026-12-29 | **Sesión renovada con el uso (ADR-024, RNF-26).** El JWT lleva `ini` (hora del inicio de sesión, sin migración); `autenticar` la renueva como mucho una vez por minuto: `exp = min(ahora + JWT_EXPIRES_IN, ini + SESION_MAXIMA)`, cookie con el `Max-Age` que queda y `csrf_token` con el mismo valor (§6, §7). La demo no se renueva. Nueva variable `SESION_MAXIMA` (12 h). Navegador: `utilidades/sesion-viva.js` (el reloj del pomodoro pide `GET /auth/me` cada 10 min mientras corre algo) y `utilidades/volver.js` (al entrar de nuevo, la misma pantalla) (§2.4) | RNF-26, RF-06, RF-35, RF-36 |
| 1.32 | 2026-12-29 | **La app pasa a llamarse «Enfoque»** y estrena el logo «anillo de enfoque» (guía 1.20, SRS 1.19). Subdominio de producción: **`enfoque.shonnatech.com`** (§12.2). Archivo nuevo `public/img/favicon.svg` (el anillo más grande, para 16 px) y `sw.js` v8 lo guarda para la página sin conexión. No cambian el repositorio, las bases, las rutas de la API, las variables, las cookies ni las claves de `localStorage` (§2.4) | RF-48 |
| 1.33 | 2026-12-29 | **Cierre ordenado con SIGTERM** (revisión antes de la 1.0.0): `helpers/cierre.js` deja de aceptar conexiones, termina las peticiones en curso (también por keep-alive), detiene la limpieza de demos esperando la vuelta en curso y cierra el pool; con un máximo de 10 s, después corta las conexiones y sale con 1 (§3, §8). `server.js` lo usa con SIGTERM y SIGINT. Prueba `cierre.test.js` (§9) | RNF-05 |
| 1.34 | 2026-12-29 | **Guía de despliegue** `despliegue-hostinger.md` (§12.2) y **orden corregido del modo mantenimiento**: el anterior no pedía respaldo ni decía cuándo subir el código. Si se sube antes de migrar, el código nuevo usa la base vieja; si se sube después de abrir, el código viejo usa la base nueva. Ahora: respaldo, mantenimiento, migración, código nuevo todavía en mantenimiento, abrir y verificar. Con `MANTENIMIENTO=true` la limpieza de demos no corre (§8) | RNF-05 |
| 1.35 | 2026-12-29 | **ADR-025** (modo mantenimiento por variable, no por archivo bandera) y **ADR-026** (despliegue desde la rama `produccion`, no desde `main`): las dos excepciones al estándar de despliegue, aprobadas por Eduar (§12.2, §13). **Pendiente anotado:** el script que borra lo de `log_accesos` con más de 12 meses (§4.4, §12.2) | RNF-05, RNF-19 |
- `models/demo.model.js` (`borrarVencidas()`), el único archivo de `src/` con `DELETE`: hora de corte de `SELECT NOW() - INTERVAL 5 MINUTE`, y en una transacción `sesiones_pomodoro`, `tareas` y `usuarios`, cada `DELETE` con las tres condiciones y `STRAIGHT_JOIN` desde `usuarios` (§4.4, §4.6);
- `helpers/limpieza-demos.js`: solo con `DEMO_ACTIVA=true`, al arrancar y cada 15 minutos, sin cruzarse consigo misma y con `unref()`; un fallo se deshace, se registra y espera la siguiente vuelta (§8);
- `server.js` la programa; `app.js` no (§3);
- el usuario de la app sigue sin `DELETE` en `task_manager`: darlo es un paso del despliegue (§7);
- pruebas `limpieza-demos.test.js` y dos casos en `concurrencia.test.js` (§9) | RF-58, RN-16 |
| 1.23 | 2026-12-26 | **Iteración 11, paso 3, parte B de la interfaz (por revisar):** descansos, alarma, avisos del sistema y cuenta regresiva en el título (§2.4). **Reloj en un Web Worker** (`js/utilidades/reloj-fondo.js`): solo manda un «tic» cada 250 ms (1 s con la pestaña oculta) y la página hace el cálculo de siempre; Chrome frena los temporizadores de la página oculta hasta uno por minuto, no los del worker. **Alarma con la Web Audio API y archivos propios** (`public/sonidos/*.wav`, generados por `scripts/generar-sonidos.js`; cambia lo previsto en 1.17, que era sonido sintetizado sin archivo): las 10 repeticiones (cada 3 s, máx. 30 s) se programan de una vez en el reloj del audio. **Una sola pestaña suena:** candado `navigator.locks` + el evento anotado en `localStorage`; responder en cualquiera calla todas por `BroadcastChannel`. El `AudioContext` se crea dentro del primer gesto, y su cambio de estado se publica **al soltar** (si la fila «Sonido bloqueado» desapareciera al presionar, el clic se perdería). Aviso del sistema por el Service Worker (`showNotification`, `requireInteraction`, `notificationclick` trae la pestaña). El aviso se abre con `queueMicrotask` y no con `$nextTick` (que usa `setTimeout`, frenado en segundo plano); «Ahora no» y «Entendido» responden en el store antes de cerrar el diálogo, porque con la pestaña oculta Chrome demora el evento `close`; con la pestaña visible lo envía en el mismo instante del cierre, así que el foco se devuelve justo después. Volumen y «Silenciar» en `localStorage` (`tareas:sonido`). `sw.js` v4 | RF-49, RF-52, RN-10, RNF-24 |
| 1.22 | 2026-12-26 | **Iteración 11, paso 3, parte A de la interfaz (por revisar):** nuevo `js/utilidades/modales.js`, un solo escuchador para el **cierre de todos los modales con clic por fuera** (RF-38): cada `<dialog>` declara `data-cierre-fuera` («cerrar» o «formulario») y los formularios marcan `data-con-cambios`. Las funciones puras del pomodoro (reloj, desfase, textos, validación y cuerpo del modal) van en `js/utilidades/pomodoro.js` en lugar del `tiempo.js` previsto, y se prueban sin navegador (`frontend-pomodoro.test.js`). **Al llegar a 0 se pide `GET /pomodoros/activo` en vez de `POST /terminar`**: si el reloj del navegador va un poco adelantado, «terminar» guardaría un interrumpido de 1499 s; «activo» solo cierra lo que de verdad venció según el servidor (RN-09). El desfase toma la mitad del viaje de la petición y suma 500 ms porque `ahora` llega en segundos enteros. La hoja inferior sube lo que tape el teclado (`--hueco-teclado`). La barra, la confirmación de «Terminar» y el aviso son una parte más del componente `tareas` (`barraPomodoro()`), igual que `tomarTiempo()`, porque comparten el pie fijo y el manejo del foco | RF-37, RF-38, RF-42, RF-43, RF-48 a RF-51, RN-11 |
| 1.21 | 2026-12-24 | **Iteración 11, paso 3, backend de la configuración (por revisar):** `GET /tareas/{uuid}/configuracion-pomodoro` agrega **`generales`** (los valores generales del usuario, o `null`): el modal los necesita para el texto «Vuelve a tus valores generales: 30, 5, 15 y 4.» de «Restablecer valores» (ADR-021 §7), y la forma de 1.20 no los traía. El ciclo se calcula en `posicionEnCiclo()`, una función pura del modelo. Pruebas en `configuracion-pomodoro.test.js` (§9) | RF-50, RF-51, RN-12, RN-13 |
| 1.20 | 2026-12-24 | **Iteración 11, configuración del pomodoro (diseño aprobado por Eduar el 2026-12-24; migración `2026-12-24-configuracion-pomodoro.sql`):** cuatro columnas `pomodoro_*` que admiten NULL en `tareas` y en `usuarios`, con un CHECK «las cuatro o ninguna» y los límites; en `sesiones_pomodoro`, una copia de lo que se usó (`descanso_planeado_segundos`, `descanso_largo_planeado_segundos`, `pomodoros_por_ciclo`) (§4, **ADR-021**). El servidor resuelve la prioridad tarea > usuario > fábrica en el mismo `INSERT … SELECT` que inicia, y guarda la configuración en la misma transacción. Valores de fábrica y límites en `src/config/pomodoro.js`. El ciclo pasa a un contador del usuario y del día con el ciclo de cada sesión (§4.5, PA-15 opción A). El CHECK «las cuatro o ninguna» exige `IS NOT NULL` en las cuatro, porque un CHECK que da NULL se acepta (corrección de Eduar). «Restablecer valores» vuelve a los generales y quita los valores propios de la tarea (`{ restablecer: true }`), o carga los de fábrica. En móvil, el modal se desplaza y deja sus botones siempre visibles, también con el teclado abierto (§2.4). `POST /tareas/{uuid}/pomodoros` acepta un cuerpo opcional y hay un endpoint nuevo `GET /tareas/{uuid}/configuracion-pomodoro` (§5). Componente `tomar-tiempo.js` (§2.4) | RF-40, RF-43, RF-44, RF-48 a RF-51, RN-07, RN-09, RN-12, RN-13 |
| 1.19 | 2026-12-22 | **Iteración 11, modelo:** el modelo se llama `sesion-pomodoro.model.js`, como su tabla (igual que `log-acceso.model.js`), y tiene sus propias pruebas `sesion-pomodoro.test.js`; el ciclo del descanso largo cuenta el **día del inicio de la sesión** y solo los completados que empezaron antes que ella, no `CURDATE()`, para que el de las 11:50 p. m. cuente para su día (§4.5); terminar no cierra vencidos antes, porque su fórmula ya cierra un vencido igual que RN-09 (§4.2); un CHECK que falla en MariaDB se reconoce por `errno` 4025 y no por `code` (§9) | RF-44, RN-09, RN-12 |
| 1.18 | 2026-12-21 | **Iteración 11, base de datos (revisión de Eduar):** se corrige la regla `chk_sesiones_pomodoro_cierre` (la versión 1.17 aceptaba una sesión cerrada sin fin o sin duración); la migración se fecha el 2026-12-21; se documenta que `CREATE TABLE IF NOT EXISTS` no actualiza una tabla existente y que las llaves foráneas no usan `CASCADE` ni `SET NULL` por la columna generada (§4.3) | RF-44, RN-07 |
| 1.17 | 2026-12-21 | **Iteración 11, pomodoro (diseño):** tabla `sesiones_pomodoro` con un solo pomodoro en curso por usuario garantizado por un índice único sobre una columna generada, y migración con su reversión (§4); cinco endpoints nuevos y tiempo invertido en el detalle de la tarea (§5); el reloj del servidor manda y el pomodoro vencido se cierra al leerlo (**ADR-019**); exportación CSV/JSON como archivo, con BOM y protección contra fórmulas (**ADR-020**, §6); store `pomodoro`, sincronización entre pestañas y avisos del navegador (§2.4); pie fijo que no tapa la lista (§2.4); ciclo del descanso largo calculado por el servidor; **zona horaria de Colombia** documentada y exigida aunque la base esté en UTC (§4.5); pruebas nuevas, también de zona horaria y del cierre de vencidos antes del total y la exportación (§9) | RF-13, RF-16, RF-40 a RF-49, RN-07 a RN-12, RNF-21 a RNF-23 |
| 1.15 | 2026-12-19 | **Etapa 8, pruebas automáticas:** seis archivos en `tests/` y un apoyo común `tests/ayudas/preparar.js` que fuerza `task_manager_test` antes de cargar la app y se niega a borrar en otra base; los archivos corren uno tras otro (`--test-concurrency=1`) porque cada uno vacía la base al empezar (§3, §9, §10) | RNF-13 |
| 1.14 | 2026-12-19 | **Etapa 7, paso 3 (interfaz):** las páginas privadas se protegen en el servidor con `paginas-privadas.js`, antes de `express.static`: `/` sin sesión → 303 a `login.html`; con sesión vencida o alterada → página 401; `login.html` y `registro.html` con sesión → 303 a `/` (RF-35). En el frontend un 401 de la API lleva a `errores/401.html` (antes decía `login.html`: así el usuario sabe por qué salió) y un 403 pide un token CSRF nuevo y reintenta una vez antes de ir a `errores/403.html` (§3, §8). Borrador del formulario por usuario (estándar §3.4) y se borra al cerrar sesión | RF-01 a RF-08, RF-35, RNF-20 |
| 1.11 | 2026-12-19 | **Accesibilidad y rendimiento (5B):** compresión de respuestas con `compression` (§1); la lista dibuja solo la vista visible, tarjetas o tabla, con `x-if` (§2.4); `modulepreload` de los módulos del frontend; parche local de Alpine CSP (ADR-015) | RNF-16 |

---

## 1. Stack tecnológico

| Capa | Tecnología | Motivo |
|---|---|---|
| Entorno de ejecución | Node.js 24.x | Objetivo del aprendizaje |
| Framework HTTP | Express 5.x | Estándar de facto, mínimo y fácil de entender |
| Módulos | ES Modules (`"type": "module"`, `import/export`) | Sintaxis moderna, igual a la del navegador (ADR-001). **Aplicado desde la etapa 1** |
| Base de datos | MariaDB 10.11.8 o superior (local 10.11, Hostinger 12.3). **No funciona con MySQL** (§4.6) | Ya se domina; es la que ofrece Hostinger |
| Driver BD | `mysql2/promise` | Soporta async/await y consultas preparadas |
| Contraseñas | `bcrypt` | Hash seguro |
| Sesión | `jsonwebtoken` + `cookie-parser` | JWT en cookie httpOnly |
| Seguridad HTTP | `helmet`, `express-rate-limit` | Cabeceras seguras y límite de intentos |
| Compresión | `compression` (middleware oficial de Express) | Respuestas de texto comprimidas con gzip o brotli: la página pasa de ~250 KiB a ~136 KiB (etapa 5B) |
| Configuración | `process.loadEnvFile()` (integrado en Node) | Lee `.env` sin instalar `dotenv`; las variables del sistema (Hostinger, pruebas) tienen prioridad (ADR-018) |
| Frontend | HTML + CSS (design tokens) + **Alpine.js 3** + Fetch | La API JSON queda intacta; se practica Fetch/async-await; Alpine evita manipular el DOM a mano; herramienta ya conocida |
| Iconos y fuente | Lucide (SVG) + Inter (`.woff2` local) | Definidos en la guía de diseño |
| Pruebas | `node:test` (integrado en Node) + `supertest` | Sin instalar frameworks de pruebas pesados |
| Desarrollo | `node --watch-path=src` | Reinicio automático sin instalar nodemon; solo vigila `src/` |
| Versionado | Git + GitHub (repo público) | Portafolio y despliegue |
| Producción | Hostinger (Web App Node.js) | Cuenta de hosting existente; plan confirmado |

## 2. Arquitectura

### 2.1 Vista general

```mermaid
flowchart TD
    N["Navegador<br/>HTML + CSS + Alpine.js + Fetch"]
    subgraph S["Node.js + Express (un solo proceso)"]
        ST["express.static → public/"]
        MW["Middlewares<br/>helmet · json · autenticar · validar"]
        R["Rutas /api/*"]
        C["Controladores"]
        M["Modelos"]
        E["manejarErrores"]
        MW --> R --> C --> M
        C -. error .-> E
    end
    DB[("MySQL / MariaDB")]
    N -- "GET archivos" --> ST
    N -- "HTTP/JSON + cookie" --> MW
    M -- "SQL preparado" --> DB
```

### 2.2 Patrón MVC y responsabilidades

| Capa | Carpeta | Responsabilidad |
|---|---|---|
| Rutas | `src/routes/` | Asocian método + URL con un controlador y sus middlewares |
| Controladores | `src/controllers/` | Leen la petición, llaman al modelo y arman la respuesta HTTP (incluida la forma pública del registro: qué campos ve el cliente) |
| Modelos | `src/models/` | Únicos que tocan los datos (hoy un arreglo en memoria; SQL desde la etapa 6). Funciones `async` que devuelven copias |
| Middlewares | `src/middlewares/` | Autenticación, validación, manejo de errores, 404 |
| Validadores | `src/validators/` | Reglas de validación de datos de entrada |
| Configuración | `src/config/` | Lectura de variables de entorno y pool de conexión |
| Vista | `public/` | Frontend estático (HTML + CSS + Alpine.js) que consume la API |

### 2.3 Flujo de una petición (ejemplo: crear tarea)

```mermaid
sequenceDiagram
    participant A as Alpine (navegador)
    participant X as Express
    participant V as validar(tareaSchema)
    participant C as tareasController
    participant M as TareaModel
    participant D as MySQL
    A->>X: POST /api/v1/tareas (JSON + cookie)
    X->>X: express.json() y autenticar → req.usuario
    X->>V: revisa campos
    alt datos inválidos
        V-->>A: 400 con detalles por campo
    end
    V->>C: crear(req, res)
    C->>M: crear(usuarioId, datos)
    M->>D: INSERT … (uuid, …, estado) VALUES (?, ?, …, 'activo')
    D-->>M: insertId
    M-->>C: tarea
    C-->>A: 201 { ok, mensaje, datos }
    A->>A: agrega la tarea a la lista reactiva
```

1. En el navegador, el componente Alpine llama a `api.crearTarea(datos)`, que hace `fetch('POST /api/v1/tareas', { body: JSON })` con la cookie de sesión.
2. `express.json()` convierte el body en un objeto.
3. El middleware `autenticar` verifica el JWT y añade `req.usuario`.
4. El middleware `validar(tareaSchema)` revisa los campos; si fallan → 400.
5. `tareasController.crear` llama a `TareaModel.crear(usuarioId, datos)`.
6. El modelo genera el `uuid` y ejecuta `INSERT ...` con parámetros `?` y `estado = 'activo'` explícito.
7. El controlador responde `201` con `{ ok: true, mensaje: "Tarea creada.", datos: tarea }` usando `responderExito`.
8. Alpine agrega la tarea a su lista reactiva y la interfaz se actualiza sola.
9. Si algo lanza un error, Express 5 lo pasa automáticamente al middleware `manejarErrores`.

### 2.4 Organización del frontend con Alpine

| Archivo | Responsabilidad |
|---|---|
| `js/api.js` | Funciones `fetch` reutilizables (`listarTareas`, `crearTarea`…). Manejo común de errores y de 401 (lleva a la página 401, RF-35). *(1.24)* `resumenTiempos()` y `descargarTiempos()`: el modal «Exportar tiempos» recibe el 401 como error (`avisarSesion`) y lo muestra adentro; `descargarTiempos()` devuelve el `Blob` y `Content-Disposition` en vez de leer JSON. *(1.30)* **Modo demo:** `sesion.js` lo enciende (`activarModoDemo()`) cuando `/auth/me` dice `es_demo`; desde ahí un 401 manda el evento `demo-terminada` (abre «La demo terminó») en vez de ir a la página 401. `usuarioActual()` devuelve también `desfaseMs` (cabecera `Date` + 500 ms − mitad del viaje). `crearDemo()` y `salirDeDemoTerminada()` (logout público, que no vuelve a abrir el aviso) |
| `js/componentes/tareas.js` | Componente Alpine `Alpine.data('tareas', ...)`: lista (buscar, filtrar, ordenar, paginar), menú ⋮, detalle, completar y eliminar. Se une con `formulario-tarea.js` en un solo componente |
| `js/componentes/formulario-tarea.js` | Formulario de crear y editar (P-05): validación en tiempo real con los límites del validador, errores del servidor por campo y borrador en `localStorage` |
| `js/componentes/auth.js` | Componentes de login y registro. *(1.30)* «Probar la demo» (`botonDemo()`): visible si `GET /configuracion` dice `demo_activa`; ayuda con `demo_duracion_segundos`; `POST /auth/demo` y a `/`, o el mensaje del 409, 429 o 503 bajo el botón. En el registro, solo con el registro cerrado; con `x-data` en `<body>` para cambiar también el panel |
| `js/componentes/avisos.js` | Avisos (toasts) de éxito, error e información *(1.22)*: `Alpine.store('avisos')`, que cualquier componente usa, y el componente que los dibuja |
| `js/utilidades/fechas.js` | Fecha de hoy en Colombia y fechas en formato es-CO |
| `js/componentes/pomodoro.js` | *(Iteración 11)* `Alpine.store('pomodoro')`: el pomodoro activo, el **descanso** (1.23), la cuenta regresiva, el aviso al terminar, las preferencias de sonido y el permiso de avisos, que cualquier componente consulta (la lista lo usa para deshabilitar «Tomar tiempo»). `barraPomodoro()` *(1.22)*: la **barra del pomodoro** (también en descanso, con «Saltar descanso»), el **aviso al terminar** («Iniciar descanso» / «Iniciar otro pomodoro» / «Ahora no»), la confirmación de «Terminar» y el modal **«Sonido y avisos»** (1.23), como una parte más del componente `tareas` (comparten el pie fijo y el foco). El título de la pestaña lo escribe un `Alpine.effect` (1.23). Al eliminar o completar la tarea del pomodoro en curso, `meta.pomodoro_terminado` limpia el store (RN-11). Ver «Temporizador» abajo |
| `js/componentes/tomar-tiempo.js` | *(Iteración 11, SDD 1.20)* Modal «Tomar tiempo» (RF-50, RF-51): pide `GET /tareas/{uuid}/configuracion-pomodoro`, valida en tiempo real con los límites que trae esa respuesta (los mismos del validador), muestra «Guardar los cambios en» solo si algún valor cambió, «Restablecer valores» con los de fábrica que trae la respuesta, y el foco inicial en «Iniciar pomodoro». Al iniciar envía `{ configuracion, guardar_en }` solo si hubo cambios, o `{ restablecer: true }` si la tarea tenía valores propios y se restablecieron (ADR-021 §7). **En móvil** (hoja inferior): el modal es una columna flex con `max-height` igual al alto *visible* de la pantalla; la cabecera y el pie con «Iniciar pomodoro» y «Cancelar» no se encogen (`flex-shrink: 0`) y solo el cuerpo se desplaza (`overflow-y: auto`, `overscroll-behavior: contain`). El alto visible sale de `window.visualViewport` (evento `resize`), que es el que se achica cuando se abre el teclado, en la variable CSS `--alto-visible`; sin `visualViewport` se usa `100dvh`. Así los botones quedan encima del teclado; y como en muchos celulares el teclado tapa la página sin achicarla, la hoja además sube `--hueco-teclado` (`innerHeight − visualViewport.height − offsetTop`) *(1.22)*. Al enfocar un campo se llama a `scrollIntoView({ block: "nearest" })` y el cuerpo tiene `scroll-padding-bottom`, para que el campo no quede debajo del pie (WCAG 2.4.11). La página de fondo no se desplaza mientras el modal está abierto |
| `js/componentes/exportar-tiempos.js` | *(Iteración 11, paso 4, SDD 1.24)* Modal «Exportar tiempos», una parte más del componente `tareas` (como `tomarTiempo()`). Se abre con el rango por defecto (del 1 del mes a hoy) y el foco en «Desde». Cada cambio de fecha se valida al instante con `utilidades/exportar.js` (los mismos textos del validador del servidor) y, si el rango es válido, pide el resumen 300 ms después (`GET /pomodoros?…&por_pagina=1`): «12 sesiones · 5 h 0 min». Solo vale la respuesta de la última consulta. Sin sesiones o con errores, «Descargar» queda `disabled` y el motivo se lee en el resumen (`role="status"`) o en el campo. La descarga usa `descargarTiempos()` de `api.js` (`fetch` → `Blob` → `<a download>` temporal, con el nombre de `Content-Disposition`); al terminar cierra el modal y muestra «Descargaste 12 sesiones en tiempos-….csv.». Un 401 **no** lleva a la página 401: el modal lo muestra con «Iniciar sesión» y conserva las fechas (`pedir(…, { avisarSesion: true })`). El clic por fuera cierra (no hay nada que guardar) |
| `js/utilidades/exportar.js` | *(1.24)* Lógica pura del modal, probada sin navegador: rango por defecto, errores del rango, textos del resumen y del botón, y el nombre del archivo de `Content-Disposition` |
| `js/utilidades/pomodoro.js` | *(Iteración 11; en 1.22 reemplaza al `tiempo.js` previsto)* Funciones puras, sin DOM: desfase y tiempo restante, `18:42` y su versión hablada, «6 min 18 s», el texto del aviso al completar, la validación del modal «Tomar tiempo» (las mismas reglas del validador) y el cuerpo que se envía al iniciar; *(1.23)* los textos del descanso, la lectura segura del descanso y de las preferencias guardadas en `localStorage`, la curva del volumen, cuándo empieza cada repetición de la alarma y el título de la pestaña. Se prueban con `node:test` |
| `js/utilidades/modales.js` | *(1.22, RF-38)* Comportamiento común de todos los `<dialog>`: **clic por fuera** con un solo escuchador en `document` (delegación de eventos). Guarda dónde empezó el clic (`pointerdown`) y solo cierra si el `click` también termina fuera del rectángulo del modal; el fondo (`::backdrop`) llega con `target` = el `<dialog>`. Cada modal declara `data-cierre-fuera="cerrar"` (detalle, confirmaciones, avisos: `close()`, que equivale a «Cancelar») o `"formulario"` (cierra solo si `data-con-cambios` no es `"true"`). El foco vuelve con el evento `close` de cada modal. También escribe `--alto-visible` y `--hueco-teclado` desde `visualViewport` y lleva a la vista el campo enfocado de un cuerpo que se desplaza |
| `js/utilidades/alertas.js` | *(Iteración 11, 1.23)* **Sonido** con la Web Audio API y los archivos propios de `public/sonidos/`: el `AudioContext` se crea dentro del primer gesto (clic o tecla) y, mientras no exista o esté suspendido, el estado es «bloqueado»; las repeticiones se programan de una vez con `start(cuando)` y `callar()` las detiene. **Aviso del sistema** con la Notification API (por el Service Worker si existe). **Turno entre pestañas** con `navigator.locks.request(…, { ifAvailable: true })` + el evento anotado en `localStorage`. Todo opcional: si algo falla devuelve `false` y el aviso dentro de la página ya salió (RF-49) |
| `js/utilidades/reloj-fondo.js` | *(1.23)* **Web Worker** clásico (archivo propio por la CSP `script-src 'self'`): con `{ tipo: "latir", cada }` manda `"tic"` cada `cada` ms; con `{ tipo: "parar" }` se detiene. No sabe nada del pomodoro: solo despierta a la página. Si no se puede crear, el store usa `setInterval` |
| `js/componentes/demo.js` | *(1.30, RF-59)* Componente `demo`: la **banda** fija arriba y el aviso **«La demo terminó»**. Arranca con el evento `demo-iniciada` que manda `sesion.js` cuando `/auth/me` dice `es_demo: true`; sin él no hace nada y la página queda igual. Cada segundo calcula la fase con `faseDemo(vence_en, Date.now() + desfase)` (el reloj del servidor, como el pomodoro) y la revisa al volver a la pestaña. Faltando 5 minutos cambia a advertencia y lo anuncia una vez (`role="status"`). Al vencer, o con el evento `demo-terminada` (un 401 en modo demo), abre el aviso: sin `data-cierre-fuera` y con `@cancel` que impide Esc; si el navegador lo cierra igual, lo vuelve a abrir. «Probar otra demo» cierra la sesión que quede (`POST /auth/logout` público) y crea otra; «Volver al inicio» la cierra y va a `/login.html`. Mide su alto en `--alto-banda` (`ResizeObserver`): los avisos bajan eso |
| `js/utilidades/demo.js` | *(1.30)* Funciones puras de la demo, probadas sin navegador: duración en palabras, ayuda del botón, hora de vencimiento (12 horas, espacios que no se parten, «a la 1:34»), fase (`normal`, `aviso` en los últimos 5 min, `terminada`) y textos largo y corto de la banda |
| `js/utilidades/sesion-viva.js` | *(1.31, ADR-024)* `crearRenovador()`: con un pomodoro o un descanso en marcha (y sin ser demo), si pasaron 10 minutos desde la última respuesta del servidor (`ultimaActividad()` de `api.js`), pide `GET /auth/me` (`mantenerSesion()`), una a la vez. Lo llama `tic()` del store del pomodoro, que late también en segundo plano por el Web Worker |
| `js/utilidades/volver.js` | *(1.31, ADR-024)* Guarda en `sessionStorage` (`tareas:volver`) la ruta de la lista con su búsqueda y el uuid del usuario (`tareas.js` al cambiar la URL y `sesion.js` al saber quién es). Después del login, `destinoTrasLogin()` vuelve ahí solo si es el mismo usuario y la ruta es de la app (`/` o `/index.html` con su `?…`; nunca `//otro-sitio`). «Cerrar sesión» la olvida |
| `js/main.js` | Registra los componentes y arranca Alpine |

**Temporizador del pomodoro (RNF-22, ADR-019):**
- El navegador **no cuenta segundos**. Al recibir el pomodoro guarda `fin_planeado` y el desfase con el reloj del servidor (`desfase = ahora_del_servidor - Date.now()`; desde 1.22, `ahora + 500 ms − mitad del viaje de la petición`, porque `ahora` llega en segundos enteros). Cada 250 ms calcula `restante = fin_planeado - (Date.now() + desfase)` y actualiza la barra y el título de la pestaña. Si el navegador frena el intervalo en una pestaña de fondo, al volver el cálculo sigue siendo exacto.
- **Quién despierta a la página** *(1.23, RNF-24)*: con la pestaña oculta, Chrome frena los `setTimeout`/`setInterval` de la página a uno por segundo y, después de 5 minutos, a **uno por minuto**: la alarma sonaría hasta 59 s tarde. Por eso el «tic» lo da un **Web Worker** (`reloj-fondo.js`), cuyos temporizadores no se frenan así: cada 250 ms con la pestaña visible y cada 1 s oculta (basta para el título y la alarma); late solo mientras hay pomodoro o descanso. Tampoco se usan temporizadores de la página en el camino de la alarma: los 3 s de espera entre consultas al servidor se comparan con la hora, y el aviso se abre con `queueMicrotask`.
- Al llegar a 0 (más 1 s de margen) pide `GET /pomodoros/activo` *(cambiado en 1.22; antes `POST /terminar`)*: el servidor cierra el pomodoro como `completado` solo si de verdad venció con su reloj (RN-09) y lo devuelve en `meta.cerrado`, con la duración (nunca más de la planeada) y el ciclo. Si este equipo iba adelantado, la respuesta trae el pomodoro todavía en curso con su `ahora`, y la cuenta se corrige sola; con `POST /terminar` se habría guardado como interrumpido. Si ya no está y no lo cerró esta consulta (lo cerró otra pestaña), el aviso sale con los minutos que conocía la pestaña. Luego se muestra el aviso (RF-49), y después la alarma y el aviso del sistema (1.23). Solo suena si la cuenta de una pestaña llegó a cero; si el usuario pulsó «Terminar», no.
- **Recuperar:** al cargar la página, al volver a la pestaña (`visibilitychange`) y al recuperar la red se pide `GET /pomodoros/activo`. Si el servidor cerró uno vencido en esa consulta, lo informa en `meta.cerrado` y se avisa «terminó mientras no estabas» (RF-43).
- **Varias pestañas:** un `BroadcastChannel('tareas-pomodoro')` avisa a las demás pestañas cuando una inicia o termina un pomodoro, para que todas muestren lo mismo sin esperar. La garantía real de «uno solo» está en la base de datos (RN-08).
- **Descanso** (RN-10, 1.23): solo en el navegador y con el reloj del equipo. «Iniciar descanso» guarda `{ id, fin, minutos, largo, tarea }` en `localStorage` con la clave `tareas:descanso:<uuid del usuario>` (se lee con `leerDescanso`, que descarta lo que no tenga esa forma) y lo envía a las demás pestañas. Al recargar se recupera cuando `sesion.js` ya sabe quién es el usuario; si terminó con la página cerrada (hace menos de 12 h), sale un aviso de información. Cada pestaña detecta su fin por su cuenta; el turno evita que suenen dos. «Saltar descanso» lo borra sin alarma. Un pomodoro nuevo (en cualquier pestaña) termina el descanso. Se borra al cerrar sesión, como el borrador.
- **Alarma** (RF-49, 1.23): fin del trabajo (`fin-trabajo.wav`, tres notas que suben) y fin del descanso (`fin-descanso.wav`, dos pares que bajan). Las 10 repeticiones (una cada 3 s, máximo 30 s) se programan **de una vez** en el reloj del audio (`AudioBufferSourceNode.start(cuando)`), que corre en el hilo de audio aunque la página esté frenada. Volumen con un `GainNode` (curva al cuadrado). Responder el aviso de cualquier forma (botón, Esc, clic por fuera) llama a `callar()` y avisa a las demás pestañas (`{ tipo: "respondido" }`).
- **Una sola pestaña suena** (1.23): solo compiten las pestañas que **pueden** sonar (sonido activo y no silenciado). Cada una pide `navigator.locks.request("tareas:alarma", { ifAvailable: true })`; la que gana anota el evento (`trabajo:<uuid de la sesión>` o `descanso:<id>`) en `localStorage` y conserva el candado mientras suena, así las demás lo ven ocupado o ya anotado. El aviso del sistema usa otro turno (`tareas:aviso-sistema`) y además su `tag`, que reemplaza en vez de duplicar.
- **Sonido bloqueado** (1.23): los navegadores no dejan sonar audio sin un gesto previo. El `AudioContext` se crea dentro del primer `pointerdown`, `keydown`, `touchend` o `click` (escuchadores en captura sobre `document`, comprobando `navigator.userActivation.isActive` para no dejar advertencias en la consola). Mientras tanto la barra muestra «Sonido bloqueado» y «Activar sonido». El cambio de estado se publica **al soltar** (`pointerup`/`keyup` + `setTimeout 0`): si la fila desapareciera al presionar, el botón de debajo se correría y el clic se perdería.
- **Título de la pestaña** (RF-48, 1.23): un `Alpine.effect` escribe «18:42 · Enfoque», «Descanso 4:59 · Enfoque» o el nombre del aviso («Pomodoro completado · Enfoque»); sin nada en curso, el título original. Con la pestaña oculta se actualiza con el tic del worker.
- **Ciclo (RN-12):** el navegador no lo cuenta. El servidor entrega `numero_en_ciclo` y `pomodoros_por_ciclo` (el «2 de 4») con el pomodoro, y `descanso_minutos` (el corto o el largo de esa sesión) al terminarlo; así dos pestañas o dos dispositivos muestran el mismo número.
- **Pie fijo que no tapa la lista (RF-48):** la barra del pomodoro y «Nueva tarea» van dentro de **un solo contenedor fijo** abajo (`.pie-fijo`). Un `ResizeObserver` mide su alto real (cambia si la barra aparece, si el texto se parte en dos líneas o con el zoom) y lo escribe en la variable CSS `--alto-pie`. La lista usa `padding-bottom: calc(var(--alto-pie) + 16px)` para que al final quede la última tarea completa por encima, y la página usa `scroll-padding-bottom` con el mismo valor para que lo que recibe el foco con Tab nunca quede debajo del pie (WCAG 2.2, 2.4.11 «Foco no tapado»). En escritorio la barra es una tarjeta abajo a la derecha y aplica la misma regla.
- **Permiso de notificaciones** *(1.23)*: nunca se pide al abrir la página: solo el clic en «Activar avisos» (en la barra mientras el permiso esté sin decidir, o en «Sonido y avisos») llama a `Notification.requestPermission()`. El permiso se vuelve a leer al volver a la pestaña y con `navigator.permissions.query`. El aviso se muestra con `registration.showNotification` (en Android `new Notification` no está permitido; si no hay Service Worker se usa `new Notification`), con `requireInteraction` y el `tag` del evento; se cierra al responder en la página (`getNotifications({ tag })`). Al pulsarlo, `notificationclick` en `sw.js` trae al frente la pestaña de Enfoque o abre una.
- **Preferencias de sonido** (RF-52, 1.23): `tareas:sonido` = `{ volumen, silenciado }` en `localStorage`, por navegador; las demás pestañas se enteran con el evento `storage`. Se leen con `leerPreferenciasSonido`, que vuelve a los valores de fábrica (70 % y sin silenciar) si el texto está dañado.

Reglas:
- La lógica va en archivos `.js` registrados con `Alpine.data()`, **no** en expresiones largas dentro del HTML. Así el código queda ordenado y es compatible con la versión CSP de Alpine (ADR-009).
- El texto que viene del usuario se muestra con `x-text` (que usa `textContent`). **No se usa `x-html`.**

## 3. Estructura de carpetas

Estado: ✅ existe · ⏳ se crea en la etapa indicada.

```
task-manager-web/
├── public/                  # 🔶 5B — Frontend (express.static)
│   ├── index.html           # ✅ 5B — Lista de tareas (P-03, P-04)
│   ├── login.html           # ✅ 7 — P-01 Inicio de sesión
│   ├── registro.html        # ✅ 7 — P-02 Registro (entra solo al crear la cuenta)
│   ├── sw.js                # ✅ 5B — Service Worker: página "Sin conexión" al abrir sin red (ADR-017); clic en el aviso del sistema (11)
│   ├── errores/             # ✅ 5B/7 — Páginas P-08 sin JavaScript: 401, 403, 404, 500, 503 (mantenimiento) y sin-conexion.html
│   ├── css/
│   │   ├── tokens.css       # ✅ 5B — Design tokens (de la guía de diseño)
│   │   └── estilos.css      # ✅ 5B — Estilos que usan los tokens (mobile-first)
│   ├── fonts/               # ✅ 5B — Inter .woff2 (400–700) + licencia OFL
│   ├── img/logo.svg         # ✅ 5B — Logo y favicon
│   ├── sonidos/             # ✅ 11 (1.23) — fin-trabajo.wav y fin-descanso.wav, propios (scripts/generar-sonidos.js)
│   ├── vendor/
│   │   └── alpine-csp.esm.min.js # ✅ 5B — Alpine CSP 3.17.6, local (ADR-008, ADR-015)
│   └── js/                  # Iconos Lucide: SVG en línea dentro del HTML (sin carpeta icons/)
│       ├── api.js           # ✅ 5B — Único archivo que usa fetch
│       ├── main.js          # ✅ 5B — Registra componentes y arranca Alpine (lista)
│       ├── cuenta.js        # ✅ 7 — Lo mismo para login.html y registro.html
│       ├── componentes/
│       │   ├── tareas.js    # ✅ 5B — Lista, menú ⋮, detalle, completar y eliminar
│       │   ├── formulario-tarea.js # ✅ 5B — Crear y editar (P-05) con borrador
│       │   ├── avisos.js    # ✅ 5B — Toasts de éxito y error (P-07)
│       │   ├── conexion.js  # ✅ 5B — Aviso "Sin conexión" (P-08); al volver se recarga la lista
│       │   ├── auth.js      # ✅ 7 — Formularios de login y registro con validación en tiempo real
│       │   ├── sesion.js    # ✅ 7 — Nombre del usuario y «Cerrar sesión» en la cabecera («Salir de la demo», 1.30)
│       │   ├── demo.js      # ✅ 9 (1.30) — Banda de la demo y aviso «La demo terminó»
│       │   ├── pomodoro.js  # ✅ 11 — Store, barra, «Terminar», aviso, descanso, «Sonido y avisos» y título (partes A y B)
│       │   ├── tomar-tiempo.js # ✅ 11 — Modal «Tomar tiempo» y el botón en la lista, el ⋮ y el detalle
│       │   └── exportar-tiempos.js # ✅ 11 (1.24) — Modal «Exportar tiempos» (CSV/JSON), resumen y descarga
│       └── utilidades/
│           ├── fechas.js    # ✅ 5B — Hoy en Colombia y formatos es-CO
│           ├── combinar.js  # ✅ 7 — Une dos objetos de Alpine sin perder sus getters
│           ├── pomodoro.js  # ✅ 11 (1.22) — Reloj, desfase, textos y validación del modal, sin DOM
│           ├── modales.js   # ✅ 11 (1.22) — Clic por fuera de todos los modales y alto visible (RF-38)
│           ├── alertas.js   # ✅ 11 (1.23) — Alarma (Web Audio), aviso del sistema y turno entre pestañas, opcionales
│           ├── reloj-fondo.js # ✅ 11 (1.23) — Web Worker que da el «tic» aunque la pestaña esté oculta
│           ├── exportar.js  # ✅ 11 (1.24) — Rango, errores y textos del modal «Exportar tiempos», sin DOM
│           └── demo.js      # ✅ 9 (1.30) — Textos, hora y fase de la demo, sin DOM
├── src/
│   ├── app.js               # ✅ Crea y configura la app Express (sin listen)
│   ├── server.js            # ✅ Arranca el servidor (listen) — punto de entrada
│   ├── config/
│   │   ├── env.js           # ✅ 4 — Lee y valida PORT y NODE_ENV (BD en la etapa 6)
│   │   ├── db.js            # ✅ 6 — Pool de conexiones mysql2
│   │   ├── demo.js          # ✅ 9 (1.27) — Nombre, dominio @demo.invalid, correo inventado y 30 tareas de la demo; datos de ejemplo (1.28)
│   │   └── pomodoro.js      # ✅ 11 — Valores de fábrica (25, 5, 15, 4) y límites del pomodoro (ADR-021)
│   ├── helpers/             # ✅ 2–3
│   │   ├── respuestas.js    # responderExito / responderError (formato único)
│   │   ├── fechas.js        # Fechas en hora de Colombia; validar AAAA-MM-DD
│   │   ├── sesion.js        # ✅ 7 — Cookie de sesión (JWT) y token CSRF
│   │   ├── csv.js           # ✅ 11 (1.24) — Arma el CSV: BOM, «;», comillas, coma decimal y protección contra fórmulas (ADR-020)
│   │   ├── tiempos.js       # ✅ 11 (1.24) — Cada sesión como fila de la hoja de tiempos; CSV y JSON del mismo dato
│   │   ├── registrar-error.js # Detalle técnico → storage/logs/errores-AAAA-MM-DD.log
│   │   ├── limpieza-demos.js # ✅ 9 (1.29, ADR-022) — Borra las demos vencidas al arrancar y cada 15 min; solo la programa server.js
│   │   └── cierre.js        # ✅ 9 (1.33) — Cierre ordenado con SIGTERM: peticiones en curso, limpieza y pool, máximo 10 s
│   ├── routes/
│   │   ├── index.js         # ✅ 2 — monta todo bajo /api/v1 + /salud
│   │   ├── auth.routes.js   # ✅ 7
│   │   ├── tareas.routes.js # ✅ 4 — solo método + URL + middlewares + controlador (+ POST /:uuid/pomodoros en la 11)
│   │   └── pomodoros.routes.js # ✅ 11 — resumen, exportar, activo y terminar
│   ├── controllers/
│   │   ├── auth.controller.js   # ✅ 7
│   │   ├── configuracion.controller.js # ✅ 9 — GET /configuracion: qué permite la instalación (ADR-023)
│   │   ├── tareas.controller.js # ✅ 4 — lee la petición, llama al modelo, responde
│   │   └── pomodoros.controller.js # ✅ 11 — iniciar, activo, terminar, resumen y exportar (el archivo, ADR-020)
│   ├── models/
│   │   ├── usuario.model.js # ✅ 7
│   │   ├── log-acceso.model.js # ✅ 7 — log_accesos (nunca lanza error)
│   │   ├── tarea.model.js   # ✅ 6 — SQL con consultas preparadas (en la 11: tiempo invertido y cierre del pomodoro al eliminar o completar)
│   │   ├── sesion-pomodoro.model.js # ✅ 11 — sesiones_pomodoro; el reloj es el de la base (NOW())
│   │   └── demo.model.js    # ✅ 9 (1.29, ADR-022) — borrarVencidas(): el único archivo de src/ con DELETE
│   ├── middlewares/
│   │   ├── autenticar.js    # ✅ 7 — 401 sin sesión; deja req.usuario
│   │   ├── verificar-csrf.js # ✅ 7 (ADR-014) — 403 sin token CSRF válido
│   │   ├── limitar-intentos.js # ✅ 7 — 429 en login y registro; en la demo desde 1.28
│   │   ├── paginas-privadas.js # ✅ 7 — / exige sesión; login y registro llevan a / si ya la hay
│   │   ├── mantenimiento.js # ✅ 9 — Con MANTENIMIENTO=true todo responde 503
│   │   ├── exigir-registro-abierto.js # ✅ 9 (ADR-023) — 403 en el registro con REGISTRO_ABIERTO=false
│   │   ├── exigir-demo-activa.js # ✅ 9 (1.28) — 403 en POST /auth/demo con DEMO_ACTIVA=false
│   │   ├── validar.js       # ✅ 3 — ejecuta un validador; 400 con errores por campo
│   │   ├── exigir-json.js    # ✅ 3 — 415 si el cuerpo no es JSON
│   │   ├── no-encontrado.js  # ✅ 3 — 404 y 405 en JSON (ruta inexistente pedida por el navegador: página 404, ADR-016)
│   │   ├── paginas-error.js  # ✅ 5B — Páginas 404 y 500 para el navegador (P-08)
│   │   └── manejar-errores.js # ✅ 3 — JSON mal formado 400, >1 MB 413, resto 500 sin detalles
│   └── validators/
│       ├── comunes.js       # ✅ 7 — Lo compartido por los validadores
│       ├── auth.validator.js  # ✅ 7
│       ├── tarea.validator.js # ✅ 3 — RF-20 a RF-24 y fechas (ADR-013)
│       └── pomodoro.validator.js # ✅ 11 — configuración (RF-50: enteros dentro de los límites, guardar_en, restablecer); rango desde/hasta (máx. 366 días), formato y paginación (1.24)
├── database/
│   ├── schema.sql           # ✅ 6 — Creación de tablas (en la 11: + sesiones_pomodoro)
│   ├── migraciones/         # ✅ 11 — Cambios a bases que ya existen, cada uno con su reversión
│   │   ├── 2026-12-21-sesiones-pomodoro.sql
│   │   ├── 2026-12-21-sesiones-pomodoro_revertir.sql
│   │   ├── 2026-12-24-configuracion-pomodoro.sql          # ✅ 11 — ADR-021
│   │   └── 2026-12-24-configuracion-pomodoro_revertir.sql # ✅ 11
│   ├── usuario-app.sql      # ✅ 6 — Usuario de la app con permisos mínimos
│   └── pasar-tareas-de-prueba.sql # ✅ 7 — Tareas del usuario de prueba a la cuenta real
├── scripts/
│   ├── generar-sonidos.js   # ✅ 11 (1.23) — Crea los WAV de la alarma con ondas seno (npm run sonidos)
│   └── demo-local.js        # ✅ 9 (1.30) — npm run demo:local: la demo en local, solo con task_manager_test
├── storage/logs/            # ✅ 3 — errores técnicos, uno por día (en .gitignore)
├── tests/                   # ✅ 8 — npm test (node:test + supertest, base task_manager_test)
│   ├── ayudas/preparar.js   # Base de pruebas, app sin puerto, usuarios y sesión con CSRF
│   ├── auth.test.js         # RF-01 a RF-08: registro, login, JWT, tokens alterados, logout
│   ├── seguridad.test.js    # CSRF, log_accesos, páginas privadas (RF-35), cabeceras
│   ├── limites.test.js      # Límite de intentos (RNF-06), en su propio proceso
│   ├── tareas.test.js       # RF-10 a RF-17, RF-20 a RF-24, RN-01 a RN-06
│   ├── lista.test.js        # RF-12, RF-18, RF-19, RF-25, RF-26
│   ├── errores.test.js      # 404/405/400/413/415, texto dañado, 500 sin detalles
│   ├── sesion-pomodoro.test.js # ✅ 11 — el modelo, sin HTTP: RF-13, RF-40 a RF-47, RN-07 a RN-09, RN-11, RN-12
│   ├── pomodoro.test.js     # ✅ 11 — los endpoints: RF-40 a RF-45, RN-07 a RN-09, RN-11
│   ├── configuracion-pomodoro.test.js # ✅ 11 (1.21) — RF-50, RF-51, RN-12 (PA-15 A), RN-13: prioridad, guardar, restablecer, transacción, 400
│   ├── frontend-pomodoro.test.js # ✅ 11 (1.22, 1.23) — utilidades del navegador: reloj, textos, modal «Tomar tiempo», clic por fuera (RF-38); descanso, sonido y título
│   ├── exportar.test.js     # ✅ 11 (1.24) — RF-46, RF-47, RNF-21: bytes, fórmulas, suma de minutos y horas, medianoche, títulos difíciles, otros usuarios, errores; con TZ=UTC
│   ├── frontend-exportar.test.js # ✅ 11 (1.24) — rango, errores y textos del modal «Exportar tiempos»
│   ├── zona-horaria.test.js # ✅ 11 — RNF-23 con el proceso en Asia/Tokyo
│   ├── registro-cerrado.test.js # ✅ 9 — RF-53: 403, configuración pública y valor por defecto según NODE_ENV
│   ├── compatibilidad-base.test.js # ✅ 9 — RNF-25: versión mínima, MySQL, variable que falta, ON en cada conexión
│   ├── cuenta-demo.test.js # ✅ 9 (1.27) — RF-54, RN-14: variables DEMO_*, crearDemo en una transacción, demo vencida, login y registro
│   ├── demo.test.js        # ✅ 9 (1.28) — RF-55 a RF-57: POST /auth/demo, datos de ejemplo, sesión abierta, 415, límites en la base, 503 y 30 tareas
│   ├── demo-limites.test.js # ✅ 9 (1.28) — RF-57: el límite en memoria de 5 demos por hora por IP
│   ├── limpieza-demos.test.js # ✅ 9 (1.29) — RF-58, RN-16: qué borra y qué no, fallos con rollback, cada 15 min y ningún DELETE fuera de demo.model.js
│   └── concurrencia.test.js # ✅ 9 — §4.6: peticiones que se cruzan de verdad sobre los mismos datos, en los dos órdenes; la limpieza de demos (1.29)
├── docs/                    # ✅ Ámbito, SRS, SDD, guía, api.md, api.http, decisiones/, despliegues.md, plan
├── .env                     # NO se sube (en .gitignore)
├── .env.example             # ✅ Plantilla sin secretos (sí se sube)
├── .gitignore               # ✅
├── .gitattributes           # ✅ Finales de línea LF
├── package.json             # ✅
├── README.md                # ✅
├── CHANGELOG.md             # ✅
└── CLAUDE.md                # ✅
```

Separar `app.js` (configuración) de `server.js` (arranque) permite que las pruebas usen la app sin abrir un puerto.

## 4. Modelo de datos

Reglas aplicadas del estándar de base de datos: InnoDB y `utf8mb4_unicode_ci`; `estado` con CHECK e índice; `uuid` público en los recursos que van en una URL; llaves foráneas `ON DELETE RESTRICT`; `actualizado_en` nulo hasta el primer cambio. Excepción: no hay tabla `auditoria` (ADR-012).

### 4.1 Diagrama entidad-relación

```mermaid
erDiagram
    usuarios ||--o{ tareas : "tiene"
    usuarios ||--o{ log_accesos : "genera"
    usuarios ||--o{ sesiones_pomodoro : "trabaja"
    tareas ||--o{ sesiones_pomodoro : "acumula"
    usuarios {
        INT_UNSIGNED id PK
        CHAR36 uuid UK
        VARCHAR nombre
        VARCHAR correo UK
        VARCHAR password_hash
        TINYINT pomodoro_trabajo_minutos
        TINYINT pomodoro_descanso_minutos
        TINYINT pomodoro_descanso_largo_minutos
        TINYINT pomodoro_ciclo
        VARCHAR estado
        DATETIME creado_en
        DATETIME actualizado_en
    }
    tareas {
        INT_UNSIGNED id PK
        CHAR36 uuid UK
        INT_UNSIGNED usuario_id FK
        VARCHAR titulo
        TEXT descripcion
        ENUM prioridad
        DATE fecha_inicio
        DATE fecha_fin_estimada
        TINYINT completada
        DATETIME completada_en
        TINYINT pomodoro_trabajo_minutos
        TINYINT pomodoro_descanso_minutos
        TINYINT pomodoro_descanso_largo_minutos
        TINYINT pomodoro_ciclo
        VARCHAR estado
        DATETIME creado_en
        DATETIME actualizado_en
    }
    log_accesos {
        BIGINT_UNSIGNED id PK
        INT_UNSIGNED usuario_id
        VARCHAR usuario_intentado
        VARCHAR evento
        VARCHAR detalle
        VARCHAR ip
        VARCHAR navegador
        DATETIME fecha_hora
    }
    sesiones_pomodoro {
        INT_UNSIGNED id PK
        CHAR36 uuid UK
        INT_UNSIGNED usuario_id FK
        INT_UNSIGNED tarea_id FK
        DATETIME inicio
        SMALLINT duracion_planeada_segundos
        SMALLINT descanso_planeado_segundos
        SMALLINT descanso_largo_planeado_segundos
        TINYINT pomodoros_por_ciclo
        DATETIME fin
        SMALLINT duracion_segundos
        VARCHAR resultado
        INT_UNSIGNED en_curso_de UK
        VARCHAR estado
        DATETIME creado_en
        DATETIME actualizado_en
    }
```

### 4.2 Tablas

**usuarios**
| Columna | Tipo | Nulo | Defecto | Restricción | Descripción |
|---|---|---|---|---|---|
| id | INT UNSIGNED | No | AUTO_INCREMENT | PK | Identificador interno (nunca sale en la API) |
| uuid | CHAR(36) | No | — | UNIQUE | Identificador público (UUID v4, lo genera el backend) |
| nombre | VARCHAR(100) | No | — | — | Nombre visible |
| correo | VARCHAR(150) | No | — | UNIQUE | Correo de inicio de sesión, en minúsculas (RN-02) |
| password_hash | VARCHAR(255) | No | — | — | Hash bcrypt (RNF-01) |
| pomodoro_trabajo_minutos, pomodoro_descanso_minutos, pomodoro_descanso_largo_minutos, pomodoro_ciclo | TINYINT UNSIGNED | Sí | NULL | CHECK `chk_usuarios_pomodoro` (ver abajo) | *(1.20, ADR-021)* Configuración **general** del usuario («Todas mis tareas», RF-51). NULL = usa los valores de fábrica |
| es_demo | TINYINT(1) | No | 0 | CHECK `chk_usuarios_demo`; índice `idx_usuarios_demo (es_demo, vence_en)` | *(1.26; se usa desde 1.27, RF-54)* 1 = cuenta temporal de demo. Migración `2026-12-28-cuentas-demo.sql`. Solo `usuario.crearDemo()` escribe 1; `usuario.crear()` escribe 0 de forma explícita. `buscarPorUuid` calcula en la base `demo_vencida = (es_demo = 1 AND vence_en <= NOW())` y `autenticar.js` responde 401; `buscarParaLogin` agrega `AND es_demo = 0` |
| vence_en | DATETIME | Sí | NULL | CHECK `chk_usuarios_demo`: una cuenta real (0) nunca vence; una demo (1) siempre vence | *(1.26)* Hora de Colombia en que vence la demo |
| estado | VARCHAR(8) | No | 'activo' | CHECK activo/inactivo | Los usuarios no se inactivan en la v1; la columna se incluye por el estándar |
| creado_en | DATETIME | No | CURRENT_TIMESTAMP | — | Fecha de registro |
| actualizado_en | DATETIME | Sí | NULL, ON UPDATE CURRENT_TIMESTAMP | — | Último cambio |

**tareas**
| Columna | Tipo | Nulo | Defecto | Restricción | Descripción |
|---|---|---|---|---|---|
| id | INT UNSIGNED | No | AUTO_INCREMENT | PK | Identificador interno (nunca sale en la API) |
| uuid | CHAR(36) | No | — | UNIQUE | Identificador público, el que va en la URL (ADR-011) |
| usuario_id | INT UNSIGNED | No | — | FK → usuarios.id ON DELETE RESTRICT | Dueño de la tarea (RN-01) |
| titulo | VARCHAR(150) | No | — | — | RF-20 |
| descripcion | TEXT | Sí | NULL | — | Máx. 1000 caracteres, validado en la app (RF-21) |
| prioridad | ENUM('baja','media','alta') | No | 'media' | — | RF-22 |
| fecha_inicio | DATE | No | — | — | Obligatoria; si no se envía, hoy (ADR-013, RF-23) |
| fecha_fin_estimada | DATE | Sí | NULL | CHECK ≥ fecha_inicio | Fin aproximado (ADR-013) |
| completada | TINYINT(1) | No | 0 | — | 0 = pendiente, 1 = completada (no confundir con `estado`) |
| completada_en | DATETIME | Sí | NULL | — | Cierre real: lo pone el servidor al completar; se borra al reabrir (RN-06) |
| pomodoro_trabajo_minutos, pomodoro_descanso_minutos, pomodoro_descanso_largo_minutos, pomodoro_ciclo | TINYINT UNSIGNED | Sí | NULL | CHECK `chk_tareas_pomodoro` | *(1.20, ADR-021)* Configuración **propia de la tarea** («Solo esta tarea», RF-51). NULL = usa la general del usuario |
| estado | VARCHAR(8) | No | 'activo' | CHECK activo/inactivo | Eliminación lógica (RN-04, ADR-010) |
| creado_en | DATETIME | No | CURRENT_TIMESTAMP | — | — |
| actualizado_en | DATETIME | Sí | NULL, ON UPDATE CURRENT_TIMESTAMP | — | Último cambio |

Índices: `idx_tareas_usuario (usuario_id, estado, completada, fecha_fin_estimada)` para la lista y el orden del usuario (RF-18).

`vencida` **no es una columna**: se calcula al responder (pendiente y `fecha_fin_estimada` < hoy en Colombia, RN-05).

La búsqueda (RF-25) usa `LIKE '%texto%'`, que no aprovecha índices: recorre las tareas activas **del usuario** (el índice ya filtra por `usuario_id`). Para una lista personal de cientos de tareas es suficiente; si algún día fueran decenas de miles, se evaluaría un índice `FULLTEXT`. La intercalación `utf8mb4_unicode_ci` hace que la búsqueda ignore mayúsculas y tildes sin código extra.

**log_accesos** (estándar de BD §4.1, ADR-012)
| Columna | Tipo | Nulo | Defecto | Restricción | Descripción |
|---|---|---|---|---|---|
| id | BIGINT UNSIGNED | No | AUTO_INCREMENT | PK | — |
| usuario_id | INT UNSIGNED | Sí | NULL | Índice | NULL si el correo no existe |
| usuario_intentado | VARCHAR(150) | Sí | NULL | — | Correo escrito en un login fallido |
| evento | VARCHAR(30) | No | — | Índice | `login_exitoso`, `login_fallido`, `logout`, `sesion_expirada`, `cuenta_bloqueada` |
| detalle | VARCHAR(255) | Sí | NULL | — | — |
| ip | VARCHAR(45) | Sí | NULL | — | IPv4 o IPv6 (requiere `trust proxy`, §6) |
| navegador | VARCHAR(255) | Sí | NULL | — | User agent |
| fecha_hora | DATETIME | No | CURRENT_TIMESTAMP | Índice | — |

Solo recibe INSERT. Nunca guarda contraseñas. Retención de 12 meses (§4.4).

**sesiones_pomodoro** *(iteración 11, RF-40 a RF-47, ADR-019)*
| Columna | Tipo | Nulo | Defecto | Restricción | Descripción |
|---|---|---|---|---|---|
| id | INT UNSIGNED | No | AUTO_INCREMENT | PK | Interno (nunca sale en la API) |
| uuid | CHAR(36) | No | — | UNIQUE | Identificador público (va en la URL de «terminar») |
| usuario_id | INT UNSIGNED | No | — | FK → usuarios.id ON DELETE RESTRICT | Dueño. Se guarda aunque la tarea ya lo diga, para filtrar y para el índice único de RN-08 |
| tarea_id | INT UNSIGNED | No | — | FK → tareas.id ON DELETE RESTRICT | Tarea trabajada. `RESTRICT`: ni un `DELETE` a mano en la base puede borrar una tarea con tiempos (RN-11) |
| inicio | DATETIME | No | CURRENT_TIMESTAMP | — | Lo pone la base con su reloj (RN-07) |
| duracion_planeada_segundos | SMALLINT UNSIGNED | No | 1500 | CHECK 60 a 7200 *(1.20)* | Copia del trabajo que aplicaba al iniciar (RN-13), en segundos: 1500 de fábrica, de 1 a 120 min |
| descanso_planeado_segundos | SMALLINT UNSIGNED | No | 300 | CHECK 60 a 3600 | *(1.20)* Copia del descanso corto. Las sesiones de antes de la migración quedan con 300, que es lo que se usó |
| descanso_largo_planeado_segundos | SMALLINT UNSIGNED | No | 900 | CHECK 60 a 3600 | *(1.20)* Copia del descanso largo |
| pomodoros_por_ciclo | TINYINT UNSIGNED | No | 4 | CHECK 2 a 10 | *(1.20)* Copia de «descanso largo cada» (RN-12) |
| fin | DATETIME | Sí | NULL | — | NULL mientras está en curso |
| duracion_segundos | SMALLINT UNSIGNED | Sí | NULL | CHECK ≤ planeada | La calcula la base al terminar: `LEAST(TIMESTAMPDIFF(SECOND, inicio, NOW()), planeada)` |
| resultado | VARCHAR(12) | No | 'en_curso' | CHECK en_curso / completado / interrumpido | No se llama `estado` porque esa palabra ya significa «eliminado lógicamente» en todo el proyecto |
| en_curso_de | INT UNSIGNED, **columna generada** | Sí | `IF(resultado = 'en_curso', usuario_id, NULL)` STORED | **UNIQUE** | Truco de RN-08: vale el `usuario_id` solo mientras está en curso y NULL al terminar. Un índice único admite muchos NULL pero no dos valores iguales: un usuario no puede tener dos en curso, aunque dos peticiones lleguen al mismo tiempo |
| estado | VARCHAR(8) | No | 'activo' | CHECK activo/inactivo | Por el estándar; las sesiones no se eliminan en esta versión |
| creado_en / actualizado_en | DATETIME | — | Como en `tareas` | — | — |

Además, la regla de cierre `chk_sesiones_pomodoro_cierre`: en curso, sin `fin` y sin `duracion_segundos`; cerrada (completado o interrumpido), con los dos. Así no existe una sesión terminada a la que le falte el fin, la duración o ambos, ni una en curso con fin. *(Corregida el 2026-12-21: la versión anterior, `(resultado = 'en_curso') = (fin IS NULL AND duracion_segundos IS NULL)`, aceptaba una sesión cerrada con solo uno de los dos, porque «falso = falso» da verdadero.)*

Índices: `idx_sesiones_pomodoro_usuario (usuario_id, resultado, inicio)` para el activo, el resumen y la exportación por rango; `idx_sesiones_pomodoro_tarea (tarea_id, resultado)` para el tiempo invertido de una tarea.

**Configuración del pomodoro (1.20, ADR-021, aprobada el 2026-12-24; migración `database/migraciones/2026-12-24-configuracion-pomodoro.sql`):**

```sql
-- Igual en usuarios (chk_usuarios_pomodoro) y en tareas (chk_tareas_pomodoro):
ALTER TABLE tareas
  ADD pomodoro_trabajo_minutos TINYINT UNSIGNED NULL AFTER completada_en,
  ADD pomodoro_descanso_minutos TINYINT UNSIGNED NULL AFTER pomodoro_trabajo_minutos,
  ADD pomodoro_descanso_largo_minutos TINYINT UNSIGNED NULL AFTER pomodoro_descanso_minutos,
  ADD pomodoro_ciclo TINYINT UNSIGNED NULL AFTER pomodoro_descanso_largo_minutos,
  ADD CONSTRAINT chk_tareas_pomodoro CHECK (
    (pomodoro_trabajo_minutos IS NULL AND pomodoro_descanso_minutos IS NULL
     AND pomodoro_descanso_largo_minutos IS NULL AND pomodoro_ciclo IS NULL)
    OR
    (pomodoro_trabajo_minutos IS NOT NULL AND pomodoro_descanso_minutos IS NOT NULL
     AND pomodoro_descanso_largo_minutos IS NOT NULL AND pomodoro_ciclo IS NOT NULL
     AND pomodoro_trabajo_minutos BETWEEN 1 AND 120 AND pomodoro_descanso_minutos BETWEEN 1 AND 60
     AND pomodoro_descanso_largo_minutos BETWEEN 1 AND 60 AND pomodoro_ciclo BETWEEN 2 AND 10)
  );

ALTER TABLE sesiones_pomodoro
  ADD descanso_planeado_segundos SMALLINT UNSIGNED NOT NULL DEFAULT 300 AFTER duracion_planeada_segundos,
  ADD descanso_largo_planeado_segundos SMALLINT UNSIGNED NOT NULL DEFAULT 900 AFTER descanso_planeado_segundos,
  ADD pomodoros_por_ciclo TINYINT UNSIGNED NOT NULL DEFAULT 4 AFTER descanso_largo_planeado_segundos,
  ADD CONSTRAINT chk_sesiones_pomodoro_planeado CHECK (
    duracion_planeada_segundos BETWEEN 60 AND 7200
    AND descanso_planeado_segundos BETWEEN 60 AND 3600
    AND descanso_largo_planeado_segundos BETWEEN 60 AND 3600
    AND pomodoros_por_ciclo BETWEEN 2 AND 10
  );
```

- **«Las cuatro o ninguna»:** un CHECK **acepta** la fila cuando su condición da verdadero **o NULL**, y solo la rechaza cuando da falso. Con una sola columna vacía, la primera rama da falso, y sin `IS NOT NULL` la segunda daría NULL (`NULL BETWEEN 2 AND 10` es NULL), así que «falso OR NULL» = NULL y **la fila pasaría**. Con `IS NOT NULL` en las cuatro, la segunda rama da falso y la fila se rechaza. Se prueba con cada columna vacía por separado (corrección de Eduar, 2026-12-24). Así la prioridad nunca mezcla valores de dos niveles.
- **`TINYINT UNSIGNED`** (0 a 255) alcanza para 120 min. Las sesiones guardan segundos (`SMALLINT UNSIGNED`, hasta 65 535): 120 min son 7200 s.
- Los valores de fábrica **no se escriben en la base**: viven en `src/config/pomodoro.js` y se pasan como parámetros a la consulta.
- Sin `DELETE` ni filas nuevas: quitar los valores propios de una tarea es `UPDATE tareas SET pomodoro_… = NULL`.

**Consultas clave** (todas con el reloj de la base, `NOW()`, que es el mismo durante toda una sentencia):
- **Cerrar vencidos (RN-09),** al empezar cada operación de pomodoros del usuario:
  `UPDATE sesiones_pomodoro SET fin = inicio + INTERVAL duracion_planeada_segundos SECOND, duracion_segundos = duracion_planeada_segundos, resultado = 'completado' WHERE usuario_id = ? AND resultado = 'en_curso' AND inicio + INTERVAL duracion_planeada_segundos SECOND <= NOW()`
- **Terminar (RF-44):** `fin = LEAST(NOW(), inicio + INTERVAL … SECOND)`, `duracion_segundos = LEAST(TIMESTAMPDIFF(SECOND, inicio, NOW()), duracion_planeada_segundos)` y `resultado = IF(TIMESTAMPDIFF(…) >= duracion_planeada_segundos, 'completado', 'interrumpido')`, con `WHERE uuid = ? AND usuario_id = ? AND resultado = 'en_curso'`. **Ojo:** MySQL evalúa las asignaciones del `SET` de izquierda a derecha y cada una ve lo que cambió la anterior; por eso ninguna usa una columna que otra acaba de modificar (todas parten de `inicio` y `NOW()`). Con un pomodoro vencido esta fórmula da exactamente lo de RN-09 (`completado`, 1500 s, `fin = inicio + 25 min`): por eso cerrar vencidos usa la misma, y terminar **no** cierra vencidos antes (si lo hiciera, terminar justo al llegar a 0 respondería 409 «ya terminado»).
- **Iniciar (RF-40, RN-13; desde 1.20):** en una transacción. (1) Si llegó `restablecer`, se bloquea la tarea (`SELECT … FOR UPDATE`) y se hace `UPDATE tareas SET pomodoro_… = NULL`. Si llegó `configuracion`, se bloquea la tarea y se guarda: con `guardar_en = "tarea"`, `UPDATE tareas SET pomodoro_… = ?`; con `"todas"`, `UPDATE usuarios SET pomodoro_… = ?` y además `UPDATE tareas SET pomodoro_… = NULL` en esa tarea (ADR-021 §6). (2) `INSERT INTO sesiones_pomodoro (uuid, usuario_id, tarea_id, duracion_planeada_segundos, descanso_planeado_segundos, descanso_largo_planeado_segundos, pomodoros_por_ciclo) SELECT ?, t.usuario_id, t.id, COALESCE(t.pomodoro_trabajo_minutos, u.pomodoro_trabajo_minutos, ?) * 60, … FROM tareas t JOIN usuarios u ON u.id = t.usuario_id`. Si falla con 404, 409 o `ER_DUP_ENTRY`, `ROLLBACK`: no queda guardada la configuración. Antes de 1.20: `INSERT … SELECT` desde `tareas` con `WHERE uuid = ? AND usuario_id = ? AND estado = 'activo' AND completada = 0`. Si no inserta nada, una segunda consulta dice si fue 404 (no existe o no es suya) o 409 (completada). Si choca con `uq_sesiones_pomodoro_en_curso` (`ER_DUP_ENTRY`), 409 con el título de la tarea del pomodoro en curso.

### 4.3 Script base (`database/schema.sql`, etapa 6)

```sql
SET time_zone = '-05:00';

CREATE TABLE IF NOT EXISTS usuarios (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  uuid CHAR(36) NOT NULL,
  nombre VARCHAR(100) NOT NULL,
  correo VARCHAR(150) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  estado VARCHAR(8) NOT NULL DEFAULT 'activo',
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_usuarios_uuid UNIQUE (uuid),
  CONSTRAINT uq_usuarios_correo UNIQUE (correo),
  CONSTRAINT chk_usuarios_estado CHECK (estado IN ('activo', 'inactivo')),
  INDEX idx_usuarios_estado (estado)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tareas (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  uuid CHAR(36) NOT NULL,
  usuario_id INT UNSIGNED NOT NULL,
  titulo VARCHAR(150) NOT NULL,
  descripcion TEXT NULL,
  prioridad ENUM('baja','media','alta') NOT NULL DEFAULT 'media',
  fecha_inicio DATE NOT NULL,
  fecha_fin_estimada DATE NULL,
  completada TINYINT(1) NOT NULL DEFAULT 0,
  completada_en DATETIME NULL,
  estado VARCHAR(8) NOT NULL DEFAULT 'activo',
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_tareas_uuid UNIQUE (uuid),
  CONSTRAINT fk_tareas_usuarios FOREIGN KEY (usuario_id)
    REFERENCES usuarios(id) ON DELETE RESTRICT,
  CONSTRAINT chk_tareas_estado CHECK (estado IN ('activo', 'inactivo')),
  CONSTRAINT chk_tareas_fechas CHECK (fecha_fin_estimada IS NULL OR fecha_fin_estimada >= fecha_inicio),
  INDEX idx_tareas_usuario (usuario_id, estado, completada, fecha_fin_estimada)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS log_accesos (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT UNSIGNED NULL,
  usuario_intentado VARCHAR(150) NULL,
  evento VARCHAR(30) NOT NULL,
  detalle VARCHAR(255) NULL,
  ip VARCHAR(45) NULL,
  navegador VARCHAR(255) NULL,
  fecha_hora DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_log_accesos_usuario (usuario_id),
  INDEX idx_log_accesos_evento (evento),
  INDEX idx_log_accesos_fecha (fecha_hora)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Iteración 11 (también en database/migraciones/2026-12-21-sesiones-pomodoro.sql)
CREATE TABLE IF NOT EXISTS sesiones_pomodoro (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  uuid CHAR(36) NOT NULL,
  usuario_id INT UNSIGNED NOT NULL,
  tarea_id INT UNSIGNED NOT NULL,
  inicio DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  duracion_planeada_segundos SMALLINT UNSIGNED NOT NULL DEFAULT 1500,
  fin DATETIME NULL,
  duracion_segundos SMALLINT UNSIGNED NULL,
  resultado VARCHAR(12) NOT NULL DEFAULT 'en_curso',
  en_curso_de INT UNSIGNED AS (IF(resultado = 'en_curso', usuario_id, NULL)) STORED,
  estado VARCHAR(8) NOT NULL DEFAULT 'activo',
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_sesiones_pomodoro_uuid UNIQUE (uuid),
  CONSTRAINT uq_sesiones_pomodoro_en_curso UNIQUE (en_curso_de),
  CONSTRAINT fk_sesiones_pomodoro_usuarios FOREIGN KEY (usuario_id)
    REFERENCES usuarios(id) ON DELETE RESTRICT,
  CONSTRAINT fk_sesiones_pomodoro_tareas FOREIGN KEY (tarea_id)
    REFERENCES tareas(id) ON DELETE RESTRICT,
  CONSTRAINT chk_sesiones_pomodoro_resultado CHECK (resultado IN ('en_curso', 'completado', 'interrumpido')),
  CONSTRAINT chk_sesiones_pomodoro_cierre CHECK (
    (resultado = 'en_curso' AND fin IS NULL AND duracion_segundos IS NULL)
    OR
    (resultado <> 'en_curso' AND fin IS NOT NULL AND duracion_segundos IS NOT NULL)
  ),
  CONSTRAINT chk_sesiones_pomodoro_duracion CHECK (duracion_segundos IS NULL OR duracion_segundos <= duracion_planeada_segundos),
  CONSTRAINT chk_sesiones_pomodoro_estado CHECK (estado IN ('activo', 'inactivo')),
  INDEX idx_sesiones_pomodoro_usuario (usuario_id, resultado, inicio),
  INDEX idx_sesiones_pomodoro_tarea (tarea_id, resultado)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

**Migración (estándar de despliegue §1):** la base `task_manager` que ya existe recibe la tabla con `database/migraciones/2026-12-21-sesiones-pomodoro.sql`, ejecutada por un administrador (el usuario de la app no tiene `CREATE`). Su reversión, `…_revertir.sql`, hace `DROP TABLE IF EXISTS sesiones_pomodoro` y **avisa en su encabezado que borra los tiempos guardados**: antes de usarla se exporta. Los permisos del usuario `task_manager` (`SELECT, INSERT, UPDATE` sobre `task_manager.*`) ya cubren la tabla nueva. `CREATE TABLE IF NOT EXISTS` **no actualiza** una tabla que ya existe con otra estructura: solo evita el error. Por eso, después de aplicarla se comprueba la estructura (la verificación revisa en `information_schema.CHECK_CONSTRAINTS` que esté la regla de cierre vigente), y un cambio a una tabla con datos se hace con una migración nueva con `ALTER TABLE`, nunca revirtiendo la base real. Las llaves foráneas son `ON DELETE RESTRICT`, nunca `CASCADE` ni `SET NULL`: `usuario_id` alimenta la columna generada `en_curso_de`, y MariaDB no deja que una acción de llave foránea cambie una columna de la que depende una columna generada `STORED`.

> MySQL aplica los `CHECK` desde la versión 8.0.16 y MariaDB desde la 10.2. En versiones anteriores se ignoran, y la validación del backend sigue siendo la protección principal.

> En las etapas 2 a 5 los datos viven en un arreglo en memoria con la misma forma que la tabla `tareas` (incluidos `uuid` y `estado`). En la etapa 6 se reemplaza solo el modelo: las rutas y los controladores no cambian. Esa es una de las lecciones de MVC.

### 4.4 Decisiones de datos del proyecto

| Tema | Decisión |
|---|---|
| Restauración de inactivos | Nadie, en la versión 1 (ADR-010). Papelera en la versión 2 |
| Registros hijos al inactivar | Desde la iteración 11 las tareas tienen hijos: sus `sesiones_pomodoro`. Al inactivar una tarea **las sesiones se conservan** (no se inactivan): son tiempo trabajado de verdad y salen en la exportación con «Eliminada» (RN-11). Si la tarea tiene el pomodoro en curso, se termina en la misma transacción. Los usuarios no se inactivan en la v1; las llaves foráneas son `RESTRICT` |
| Reloj | El de la base de datos (`NOW()`) para todo lo del pomodoro: un solo reloj, el mismo para iniciar, terminar y cerrar vencidos (ADR-019) |
| Zona de las fechas del pomodoro | Hora de Colombia en todo: lo guardado, los días de `desde`/`hasta`, el ciclo del día y el CSV/JSON, aunque la base o el servidor estén en UTC (§4.5, RNF-23) |
| Duplicado con registro inactivo | No aplica en la v1 (no hay usuarios inactivos). Si se agrega en el futuro: ofrecer reactivar (regla por defecto del estándar) |
| Celular único | No aplica: el sistema no guarda celular |
| Borrado físico | **Solo las cuentas demo vencidas** (1.29, ADR-022, RN-16): `demo.model.js` borra en una transacción sus `sesiones_pomodoro`, sus `tareas` y la cuenta cuando venció hace más de 5 minutos. Cada `DELETE` exige `es_demo = 1`, `vence_en < corte` y el correo `demo-%@demo.invalid`. `log_accesos` se conserva (no tiene llave foránea). Ningún otro código borra filas: lo vigila `limpieza-demos.test.js` |
| Retención de `log_accesos` | 12 meses; depuración automática con cron de Hostinger (etapa 9). **Pendiente:** falta el script (§15, PA-16) |
| Auditoría de cambios | No se implementa (excepción ADR-012) |
| Zona horaria | `-05:00` en la conexión (`SET time_zone`) y en las fechas de la API |

### 4.5 Zona horaria (cómo funciona hoy y qué exige el pomodoro)

Colombia está siempre en **UTC−5**: no tiene horario de verano desde 1993. Por eso el proyecto usa un **desfase fijo `-05:00`** y no el nombre de la zona (`America/Bogota`). En MySQL, usar nombres exige tener cargadas las tablas de zonas horarias, que muchos hostings no traen.

**Cómo funciona hoy (desde la etapa 6):** hay tres capas, y ninguna depende de la zona del servidor.

| Capa | Dónde | Qué hace |
|---|---|---|
| 1. Sesión de MySQL | `config/db.js`: `pool.pool.on("connection", …)` ejecuta `SET time_zone = '-05:00'` en **cada conexión nueva** del pool, antes de su primera consulta (las consultas de una conexión van en fila) | `NOW()` y `CURRENT_TIMESTAMP` devuelven hora de Colombia, aunque el servidor de la base esté en UTC (`@@global.time_zone` o `SYSTEM`) |
| 2. Controlador `mysql2` | `config/db.js`: `timezone: '-05:00'` y `dateStrings: ["DATE"]` | Un `DATETIME` como `2026-12-21 09:00:00` se lee como las 9:00 de Colombia (un `Date` en 14:00 UTC); los `DATE` llegan como texto, sin conversión |
| 3. Node | `helpers/fechas.js`: `fechaHoraColombia()` y `hoyColombia()` restan 5 horas a la hora UTC y arman el texto a mano | Nada usa `getHours()`, `toLocaleString()` sin zona ni la zona del sistema: el resultado es igual con `TZ=UTC` o cualquier otra |

`schema.sql` también empieza con `SET time_zone = '-05:00'`, para los `DEFAULT CURRENT_TIMESTAMP` de quien lo ejecuta a mano.

**Reglas para el pomodoro (RNF-23):**
- Los `DATETIME` de `sesiones_pomodoro` se guardan en hora de Colombia (los pone `NOW()` en la sesión de la capa 1).
- **Rango de exportación y resumen:** `desde` y `hasta` son días de Colombia. Se convierten en `inicio >= 'desde 00:00:00' AND inicio < 'hasta + 1 día 00:00:00'`, comparando `DATETIME` locales con parámetros `?`, sin `DATE(inicio)` (así se usa el índice) y sin `CONVERT_TZ`.
- **Ciclo del día (RN-12):** *(desde 1.20, PA-15 opción A)* se leen en orden (`inicio`, `id`) los completados del **día en que empezó la sesión** hasta ella, con su `pomodoros_por_ciclo`, y se recorren en el modelo: cada uno suma 1 al contador y, si llega a su ciclo, da descanso largo y el contador vuelve a 0. Antes de 1.20 bastaba un `COUNT`, porque el ciclo era siempre 4. El rango del día no cambia: se cuentan los completados del **día en que empezó la sesión**: `o.inicio >= DATE(s.inicio) AND o.inicio < DATE(s.inicio) + INTERVAL 1 DAY`, y solo los que empezaron antes que ella (o en el mismo segundo con menor `id`). No se usa `CURDATE()`: un pomodoro de las 11:50 p. m. que se termina a las 00:15 cuenta para el día en que empezó (SRS RN-12). Los `DATETIME` ya están en hora de Colombia gracias a la capa 1.
- **CSV y JSON:** las fechas y horas salen de `fechaHoraColombia()` (capa 3), nunca de `toLocaleString()`.
- **El API** sigue entregando ISO 8601 con `-05:00` (`2026-12-21T09:00:00-05:00`), como el resto del proyecto.

**Cómo se prueba** (§9): el archivo de pruebas fuerza `process.env.TZ = "UTC"` antes de cargar la app, y luego lo repite con una zona lejana (`Asia/Tokyo`, UTC+9). Comprueba que:
- la conexión responde `@@session.time_zone = '-05:00'`;
- `TIMESTAMPDIFF(HOUR, UTC_TIMESTAMP(), NOW()) = -5`, lo que demuestra que no importa la zona del servidor de la base;
- una sesión de las 23:30 del 21 de diciembre sale en el rango del 21 y no en el del 22, y en el CSV como `2026-12-21;23:30:00`.

### 4.6 Base de datos exigida y transacciones simultáneas (1.26)

**Versión exigida: MariaDB 10.11.8 o superior. No funciona con MySQL** (RNF-25). Hay dos razones:
- desde la 10.11.8 existe `innodb_snapshot_isolation` como variable de **sesión**, y la app la fija en cada conexión;
- las migraciones usan `ADD COLUMN IF NOT EXISTS`, `DROP … IF EXISTS` y `BEGIN NOT ATOMIC`, que son de MariaDB.

**Qué hace la variable.** Con `ON`, si una transacción **leyó** algo (un `SELECT` normal) y después bloquea o cambia una fila que **otra transacción cambió** mientras tanto, MariaDB responde **1020** (`ER_CHECKREAD`) en vez de pisar ese cambio sin avisar. MariaDB 12.3, la de Hostinger, la trae en `ON`, y la local 10.11 en `OFF`.

**Cómo se fija.** En `config/db.js`, `pool.pool.on("connection", …)` ejecuta `SET SESSION innodb_snapshot_isolation = ON` en cada conexión nueva, después de `SET time_zone` (§4.5, capa 1). Así local y producción se comportan igual, y un 1020 nuevo aparece primero en las pruebas. Es `SESSION`, nunca `GLOBAL`: no cambia la base para otros programas.

**Al arrancar**, `server.js` llama a `revisarCompatibilidad()`:

| Situación | Mensaje en la consola |
|---|---|
| MySQL | «La base es MySQL 8.0.36. La app exige MariaDB 10.11.8 o superior y no funciona con MySQL.» |
| MariaDB anterior a 10.11.8 | «La base es MariaDB 10.6.18. La app exige… Antes de esa versión no existe innodb_snapshot_isolation.» |
| La variable no existe | «La base (…) no tiene la variable innodb_snapshot_isolation. La app exige…» |
| La conexión quedó en `OFF` | «La conexión quedó con innodb_snapshot_isolation = 0, no ON. Revisa que el usuario … pueda fijar variables de sesión.» |

En los cuatro casos el servidor **se detiene** (código 1), igual que con una variable de entorno inválida: esperar no lo arregla. Una base apagada, en cambio, no lo detiene (§8).

**Qué recibe el 1020.** Se comprobó con dos conexiones simultáneas en MariaDB 10.11.19 con la variable en `ON`, y falta confirmarlo en la 12.3 de Hostinger:

| Patrón | En la app | Resultado |
|---|---|---|
| `UPDATE` suelto sobre una fila que otro cambió | `terminar`, `cerrarVencidos` | Funciona |
| `BEGIN` y, como primera consulta, `SELECT … FOR UPDATE` | `bloquearTarea` (eliminar, completar), `iniciar` | Funciona |
| Correo repetido al mismo tiempo | Registro | 1062 → 409 |
| Dos pomodoros a la vez en dos tareas | `iniciar` (índice «uno en curso») | 1062 → 409 |
| `INSERT … SELECT` o `UPDATE usuarios` mientras otro cambia esa fila | `iniciar` con «Todas mis tareas» | Funciona |
| `BEGIN` y `SELECT NOW()`, sin leer tablas, y después `DELETE` | Limpieza de demos (`borrarVencidas`, 1.29) | Funciona; probado con la limpieza detenida a mitad de camino mientras la demo y una cuenta real hacen peticiones |
| **`SELECT` normal de una tabla y después bloquear o cambiar una fila que otro cambió** | Ninguna ruta | **1020** |

**Regla de las transacciones:** dentro de una transacción, **primero se bloquea** (`FOR UPDATE`, `UPDATE`, `INSERT`) **y después se lee**. El único `SELECT` normal dentro de una transacción está en `terminarEnCursoDeTarea` (`buscarPorId` y `conCiclo`), y después solo se cambia la fila de la tarea, que la misma transacción ya había bloqueado. La hora de corte de la limpieza de demos (1.29) sale de `SELECT NOW() - INTERVAL 5 MINUTE`, que no lee tablas, y sus tres `DELETE` usan `STRAIGHT_JOIN` desde `usuarios` (índice `idx_usuarios_demo`): solo bloquean las filas de las demos vencidas, nunca las de una cuenta real. Sus `JOIN` leen `usuarios` con bloqueo compartido, no con un `SELECT` normal.

**Orden de los bloqueos: primero la tarea, después la sesión.** Lo siguen iniciar, completar, eliminar y, desde 1.26, terminar y el cierre de vencidos.

**Interbloqueo corregido en `terminar`** (lo encontró `concurrencia.test.js`; corrección aprobada por Eduar el 2026-12-28):
- **Antes:** `terminar` hacía un `UPDATE` suelto, que toma la fila de la sesión y después su índice `(tarea_id, resultado)`. Completar o eliminar la tarea, en `terminarEnCursoDeTarea`, toman el índice y después la fila. Si `terminar` llegaba primero, MariaDB lo deshacía (1213).
- **Ahora:** `terminar` lee la sesión y su `tarea_id` **antes** de abrir la transacción. Dentro, primero bloquea la tarea (`FOR UPDATE`, por id y usuario, esté completada o eliminada) y después la sesión, y vuelve a comprobar que sigue en curso. Si otra petición la cerró, responde «Este pomodoro ya terminó.», igual que antes. Dentro de la transacción no hay ningún `SELECT` normal antes de los bloqueos.
- **Prueba:** terminar con completar y con eliminar, en los dos órdenes, 5 corridas seguidas y ningún 1213.

**Interbloqueo corregido en `cerrarVencidos`** (RN-09; aprobado por Eduar el 2026-12-28): tenía el mismo `UPDATE` suelto que el `terminar` anterior.
- **Quién lo llama:** `GET /pomodoros/activo`, iniciar (antes de su transacción), el detalle de la tarea (`tiempoInvertido`), el resumen y la exportación.
- **Qué pasaba:** con un pomodoro vencido y su tarea completada o eliminada al mismo tiempo, la petición que cerraba el vencido recibía 1213 y respondía 409. Se comprobó con un experimento.
- **Ahora:** busca el vencido con un `SELECT` normal, **sin transacción**. Solo si hay uno, abre la transacción y usa el mismo ayudante que `terminar` (`cerrarConBloqueos`): bloquea primero la tarea, después la sesión, y vuelve a comprobar que siga en curso y vencida.
- **Si otra petición ya lo cerró,** no es un error: no cambia nada y la petición sigue normal.
- **Sin vencido, no bloquea nada.** `GET /pomodoros/activo` se consulta seguido.
- **Prueba:** las cuatro combinaciones (activo o iniciar otra tarea, con completar o eliminar), en los dos órdenes, más una que comprueba que `activo` sin vencido responde aunque la tarea y la sesión estén bloqueadas. 5 corridas seguidas, sin 1213 ni 1020 en el log.

Con esto, todo lo que cierra o crea una sesión sigue el mismo orden: primero la tarea, después la sesión.

**Si aun así llega un 1020 o un 1213**, la API responde **409** «Otra operación cambió estos datos al mismo tiempo. Intenta de nuevo.» (§8). No hay reintento automático: se decide si los logs muestran que hace falta.

**Collation.** Todas las tablas declaran `utf8mb4_unicode_ci` y no dependen del valor por defecto de la base. MariaDB 11.5 y posteriores usan por defecto `utf8mb4_uca1400_ai_ci`: al crear la base en hPanel se revisa con `SELECT @@collation_database`.

## 5. Diseño de la API

Sigue el estándar de APIs REST de Shonna Tech (ADR-011). El detalle por endpoint (cuerpo, límites, respuestas y errores) está en **`api.md`**, y hay una colección de pruebas en **`api.http`**.

**Éxito:**
```json
{ "ok": true, "mensaje": "Tarea creada.", "datos": { "id": "3f2b9c1e-…", "titulo": "Pagar arriendo" } }
```
**Lista (siempre paginada):**
```json
{ "ok": true, "datos": [ … ], "meta": { "pagina": 1, "por_pagina": 20, "total": 35, "total_paginas": 2 } }
```
**Error de validación:**
```json
{ "ok": false, "mensaje": "Revisa los datos marcados.", "errores": { "titulo": "El título es obligatorio." } }
```
**Otro error:**
```json
{ "ok": false, "mensaje": "No encontramos esa tarea." }
```

| Método | Ruta | Body | Éxito | Errores |
|---|---|---|---|---|
| GET | `/api/v1/configuracion` | — | 200 `{ registro_abierto, demo_activa, demo_duracion_segundos }` *(1.25; `demo_activa` desde 1.28; `demo_duracion_segundos` desde 1.30, null con la demo apagada; público)* | 405 |
| POST | `/api/v1/auth/demo` | — (exige `Content-Type: application/json`) | 201 demo nueva + cookies; 200 si ya estaba en su demo *(1.28)* | 403, 405, 409, 415, 429, 503 |
| POST | `/api/v1/auth/registro` | `{nombre, correo, password}` | 201 usuario | 400, 403 *(registro cerrado, 1.25)*, 409, 429 |
| POST | `/api/v1/auth/login` | `{correo, password}` | 200 usuario + cookie `token` | 400, 401, 429 |
| POST | `/api/v1/auth/logout` | — | 200 | 401 |
| GET | `/api/v1/auth/me` | — | 200 usuario, con `es_demo` y `vence_en` *(1.27)* | 401 (también «La demo terminó…», 1.27) |
| GET | `/api/v1/tareas?completada=&buscar=&orden=&dir=&pagina=&por_pagina=` | — | 200 lista + `meta` | 400, 401 |
| GET | `/api/v1/tareas/{uuid}` | — | 200 tarea | 401, 404 |
| POST | `/api/v1/tareas` | `{titulo, descripcion?, prioridad?, fecha_inicio?, fecha_fin_estimada?}` | 201 tarea | 400, 401, 403, 409 *(demo con 30 tareas, 1.28)*, 413, 415 |
| PATCH | `/api/v1/tareas/{uuid}` | Cualquiera de `{titulo, descripcion, prioridad, fecha_inicio, fecha_fin_estimada, completada}` | 200 tarea | 400, 401, 403, 404, 415 |
| DELETE | `/api/v1/tareas/{uuid}` | — | 200 (inactiva la tarea) | 401, 403, 404 |
| GET | `/api/v1/tareas/{uuid}/configuracion-pomodoro` | — | 200 `{ valores, origen, generales, fabrica, limites }` *(1.20; `generales` desde 1.21)* | 401, 404 |
| POST | `/api/v1/tareas/{uuid}/pomodoros` | Opcional *(1.20)*: `{ configuracion: {trabajo_minutos, descanso_minutos, descanso_largo_minutos, pomodoros_por_ciclo}, guardar_en: "tarea"\|"todas" }` o `{ restablecer: true }` | 201 pomodoro en curso | 400, 401, 403, 404, 409, 415 |
| GET | `/api/v1/pomodoros/activo` | — | 200 pomodoro en curso o `null`; `meta.cerrado` si en esta consulta se cerró uno vencido | 401 |
| POST | `/api/v1/pomodoros/{uuid}/terminar` | — | 200 sesión terminada | 401, 403, 404, 409 |
| GET | `/api/v1/pomodoros?desde=&hasta=&pagina=&por_pagina=` | — | 200 sesiones terminadas + `meta` con `total` y `total_segundos` | 400, 401 |
| GET | `/api/v1/pomodoros/exportar?formato=csv\|json&desde=&hasta=` | — | 200 **archivo** (`Content-Disposition: attachment`, ADR-020) | 400, 401 |
| GET | `/api/v1/salud` | — | 200 `{estado:"en_linea", version}` | 503 |

- **Regla de propiedad y de estado:** toda consulta de tareas incluye `WHERE uuid = ? AND usuario_id = ? AND estado = 'activo'`. Así, la tarea de otro usuario, la inactiva y la inexistente responden igual: 404 con el mismo mensaje. Por eso la API nunca responde 403 en esta versión.
- **Campos permitidos en la salida:** `id` (es el uuid), `titulo`, `descripcion`, `prioridad`, `fecha_inicio`, `fecha_fin_estimada`, `completada`, `completada_en`, `vencida` (calculado), `creado_en`, `actualizado_en`. Nunca salen el id interno, `usuario_id` ni `estado`.
- **Campos aceptados en la entrada:** solo los de la tabla anterior; el resto se ignora. El cliente nunca envía `estado`, `usuario_id`, `id` ni `completada_en`.
- **Todas las rutas** responden 405 (con la cabecera `Allow`) si el método no está permitido, y 404 en JSON si la ruta no existe. 403 aparece en la etapa 7 con el token CSRF (ADR-014).
- **Buscar y ordenar (RF-25, RF-26):** `buscar` se envía a SQL **siempre como parámetro** (`titulo LIKE ? OR descripcion LIKE ?`, con `%` y `_` escapados para que se busquen como texto). `orden` y `dir` no pueden ir como parámetro `?` (SQL no lo permite en `ORDER BY`), así que el validador solo acepta valores de una **lista blanca** y el modelo los traduce con un mapa fijo: `titulo` → `titulo`, `prioridad` → `FIELD(prioridad, 'baja', 'media', 'alta')`, `fecha_fin_estimada` → `fecha_fin_estimada IS NULL, fecha_fin_estimada`. Nunca se pega texto del cliente en la consulta. Después de la columna elegida se aplica el orden de RF-18 para los empates.
- **Pomodoro (iteración 11):**
  - Pomodoro en curso: `{ "id": "<uuid>", "tarea": { "id": "<uuid>", "titulo": "Pagar arriendo" }, "inicio": "2026-12-21T09:00:00-05:00", "fin_planeado": "2026-12-21T09:25:00-05:00", "duracion_planeada_segundos": 1500, "segundos_restantes": 900, "ahora": "2026-12-21T09:10:00-05:00", "resultado": "en_curso", "numero_en_ciclo": 2, "pomodoros_por_ciclo": 4 }`. `ahora` es la hora del servidor, para que el navegador corrija su reloj (RNF-22); `numero_en_ciclo` y `pomodoros_por_ciclo` salen de RN-12 y de la copia de la sesión.
  - Sesión terminada: los mismos campos sin `segundos_restantes` ni `ahora`, más `fin` y `duracion_segundos`, y `resultado` `completado` o `interrumpido`. Si quedó `completado`, también `descanso_minutos` (el corto o el largo **de esa sesión**, RN-12), `descanso_largo` (verdadero o falso) y `completados_en_ciclo` (el «Llevas 2 de 4 para el descanso largo»).
  - **Ningún endpoint acepta horas ni segundos** (RN-07). Desde 1.20, `POST …/pomodoros` acepta un cuerpo **opcional** con la configuración en minutos y `guardar_en`. Van los dos juntos o ninguno. La otra forma es `{ "restablecer": true }`, que quita los valores propios de la tarea y arranca con los generales (o los de fábrica). Mezclar `restablecer` con `configuracion`, o mandar `restablecer` distinto de `true`, responde 400. Lo valida `pomodoro.validator.js`: cuatro **enteros** dentro de los límites de `config/pomodoro.js` y `guardar_en` en la lista blanca `tarea`/`todas`. Con un error, 400 con el campo (`configuracion.trabajo_minutos`: «Escribe un número entero de 1 a 120.»). Los demás campos se ignoran. Sin cuerpo, se usa la configuración guardada. `…/terminar` no acepta cuerpo. Los dos `POST` exigen el token CSRF.
  - **`GET /tareas/{uuid}/configuracion-pomodoro`** *(1.20)*: `{ "valores": { "trabajo_minutos": 25, "descanso_minutos": 5, "descanso_largo_minutos": 15, "pomodoros_por_ciclo": 4 }, "origen": "tarea" | "usuario" | "fabrica", "generales": { … } | null *(1.21)*, "fabrica": { … }, "limites": { "trabajo_minutos": { "min": 1, "max": 120 }, … } }`. Es la misma tarea de RF-40 (404 si no es suya, si está eliminada o si no existe). El modal la usa para llenarse, decir de dónde vienen los valores y validar con los mismos límites del servidor.
  - `desde` y `hasta` (`AAAA-MM-DD`, día en Colombia, ambos incluidos) filtran por la fecha de `inicio`. Sin ellos: del 1 del mes actual a hoy. Más de 366 días, `desde` > `hasta`, fechas inválidas o solo una de las dos: 400 con el error en el campo (`hasta`: «No puede ser anterior a «Desde» (2026-12-22).»). Un parámetro desconocido también es 400 (`usuario_id`: «Este parámetro no existe.»): los tiempos siempre son los del usuario de la sesión.
  - **Resumen `GET /pomodoros`** *(1.24)*: `datos` es la lista de sesiones terminadas (`id`, `tarea: { id, titulo, estado: "pendiente" | "completada" | "eliminada" }`, `inicio`, `fin`, `duracion_segundos`, `resultado`) y `meta` trae `desde`, `hasta`, `pagina`, `por_pagina` (20, máx. 100), `total`, `total_paginas` y `total_segundos`. El modal pide `por_pagina=1`: solo le interesan los totales.
  - **Exportar `GET /pomodoros/exportar`** *(1.24, ADR-020)*: `formato` es `csv` (por defecto) o `json`. Responde el archivo con `Content-Disposition: attachment; filename=tiempos-AAAA-MM-DD-a-AAAA-MM-DD.csv`, `Cache-Control: no-store` y `text/csv; charset=utf-8` o `application/json; charset=utf-8`. CSV: `Fecha;Hora de inicio;Hora de fin;Minutos;Horas;Tarea;Estado de la tarea;Resultado`, por ejemplo `2026-12-21;09:00:00;09:25:00;25,00;0,4167;"Diseño del logo";"Pendiente";"Completado"`. JSON: `{ exportado_en, desde, hasta, total_sesiones, total_segundos, sesiones: [{ fecha, inicio, fin, duracion_segundos, duracion_minutos, duracion_horas, tarea, tarea_id, estado_tarea, resultado }] }`. Un rango sin sesiones responde 200 con el encabezado solo o la lista vacía. Los errores siguen en JSON.
  - **Tiempo invertido (RF-13):** `GET /tareas/{uuid}` agrega `tiempo_invertido_segundos`, `pomodoros_completados` y `pomodoros_interrumpidos` (solo sesiones terminadas; el en curso no suma hasta terminar). La lista no los trae, para no sumar en cada fila.
  - **Antes de sumar el tiempo invertido** del detalle se cierran los vencidos del usuario (RN-09), para que un pomodoro abandonado ya cuente sus 25 min. Lo mismo antes del resumen y de la exportación.
  - **Al eliminar o completar** una tarea con el pomodoro en curso (RN-11), la respuesta trae `meta.pomodoro_terminado` con la sesión cerrada. La interfaz quita la barra y muestra el toast de éxito con los minutos guardados en los dos casos: «… eliminada. Se guardaron los 12 min de su pomodoro.» o «… completada. Se guardaron los 12 min de su pomodoro.». Reabrir la tarea no cambia las sesiones.
- **Hasta la etapa 7** no hay sesión: las rutas usan un usuario fijo de desarrollo (`USUARIO_DEMO_ID = 1`) para que la regla de propiedad exista desde la etapa 2.

## 6. Seguridad

| Amenaza | Medida |
|---|---|
| Robo de contraseñas | `bcrypt` con costo 12 |
| Inyección SQL | Solo `pool.execute(sql, [params])`; nunca concatenar strings |
| XSS / robo del token | JWT en cookie `httpOnly`; el texto del usuario se muestra con `x-text` (no `x-html`) |
| CSRF | Cookie `sameSite: 'strict'` + API solo JSON (415 a otros formatos) + **token CSRF** firmado en la cabecera `X-CSRF-Token` en `POST`/`PATCH`/`DELETE` (ADR-014, etapa 7). El token cubre el caso de subdominios hermanos, que `SameSite` no protege. Sin token válido → 403 y `acceso_denegado` en `log_accesos`. **Implementado:** formato `<aleatorio>.<HMAC-SHA256(uuid + aleatorio, CSRF_SECRET)>`, así el token de otra cuenta no sirve; comparación en tiempo constante (`timingSafeEqual`); se entrega al iniciar sesión, `GET /auth/me` lo repone si falta y el logout lo borra |
| Fuerza bruta | `express-rate-limit` (`middlewares/limitar-intentos.js`, decidido por Eduar el 2026-12-19): **login, 5 intentos fallidos cada 15 minutos por IP + correo** (los exitosos no cuentan); **registro, 5 cuentas creadas por hora por IP** (los errores de validación no cuentan). Al superarlo: 429 "Demasiados intentos. Espera N minutos…" con `Retry-After` y cabeceras `RateLimit` estándar. El primer bloqueo de cada ventana se registra en `log_accesos` como `cuenta_bloqueada`. Los contadores están en memoria: la app corre en un solo proceso. **Demo (1.28):** `DEMO_POR_IP` demos creadas por hora por IP (5), con dos barreras: el contador en memoria (solo cuenta el 201) y, en el controlador, el conteo de `demo_creada` de esa IP en `log_accesos` en la última hora, que sobrevive a un reinicio. `DEMO_MAXIMO_ACTIVAS` demos vigentes (503) y 30 tareas por demo (409). Ninguno usa `FOR UPDATE`: con peticiones simultáneas pueden pasarse por 1 o 2 (RN-15) |
| CSRF en `POST /auth/demo` (1.28) | No lleva token CSRF: quien llega no tiene sesión. Exige `Content-Type: application/json` aunque no haya cuerpo (`exigirTipoJson`, 415): un formulario de otro sitio no puede enviarlo, y un `fetch` de otro sitio con ese tipo necesita el permiso CORS previo, que la API no da. Sin esto, otro sitio podría dejar al visitante dentro de una demo. La sesión de una cuenta real nunca se reemplaza (409) |
| Cuerpos enormes | `express.json({ limit: "1mb" })`: más grande responde 413 (aplicado en la etapa 2, con mensaje JSON desde la etapa 3) |
| Huella del servidor | `app.disable("x-powered-by")` (etapa 3); el resto de cabeceras con `helmet` (etapa 5B) |
| Datos inválidos | Validación en el servidor con lista blanca de campos y rechazo, no "limpieza" (estándar de backend §1, etapa 3) |
| Identificadores adivinables | Las URL usan `uuid`, no el id consecutivo (ADR-011); igual se verifica la propiedad |
| IP real detrás de un proxy | En producción: `app.set('trust proxy', 1)`. Sin esto, detrás del proxy de Hostinger todas las peticiones parecen venir de la misma IP: el límite de intentos bloquearía a todos a la vez, y `express-rate-limit` avisa del error `ERR_ERL_UNEXPECTED_X_FORWARDED_FOR`. También permite que Express sepa que la conexión original es HTTPS (`req.secure`) |
| Cabeceras inseguras | `helmet()` con su CSP activa |
| Scripts externos | Alpine, fuentes e iconos alojados localmente; la CSP solo permite `'self'` (ADR-008) |
| Filtración de secretos | `.env` en `.gitignore`; `.env.example` sin valores reales (aplicado en la etapa 1) |
| Exposición de errores | `manejarErrores` oculta el stack si `NODE_ENV=production` |
| Tiempos falsos (iteración 11) | Los endpoints del pomodoro no aceptan cuerpo; inicio, fin y duración salen de `NOW()` en la base (RN-07, ADR-019). Cambiar el reloj del computador o editar el JavaScript no cambia lo guardado |
| Inyección de fórmulas en el CSV (iteración 11) | Un título como `=HYPERLINK("http://sitio-malo", "Clic")` se ejecutaría como fórmula al abrir el archivo en Excel. `helpers/csv.js` antepone `'` a todo texto que empiece por `=`, `+`, `-` o `@` **también con espacios antes** (`/^(?:\s*[=+\-@]|[\t\r])/`, 1.24), por tabulador o por retorno de carro, y pone cada campo de texto entre comillas dobles (duplicando las internas). Las columnas numéricas y las fechas las arma el servidor y van sin comillas para que Excel las tome como números. Comprobado en Excel 16 es-CO: ninguna celda del archivo queda con fórmula, y en un CSV de control sin protección Excel sí ejecuta `=1+1`, `+1+1` y `-1+1` aunque vayan entre comillas (RNF-21, ADR-020) |
| Exportar datos ajenos (iteración 11) | La consulta de exportación filtra por `usuario_id` de la sesión; no hay parámetro de usuario. Es un `GET` sin efectos, por eso no lleva token CSRF; `SameSite=Strict` impide que otro sitio la pida con la cookie |

### 6.1 Alpine.js y la CSP de `helmet`

La versión estándar de Alpine evalúa las expresiones de los atributos con `new Function()`. La CSP por defecto de `helmet` no incluye `'unsafe-eval'`, así que **la bloquea**.

| Opción | Cómo | Ventaja | Desventaja |
|---|---|---|---|
| **A (recomendada)** | Usar la versión CSP de Alpine (`@alpinejs/csp`) | Mantiene la CSP estricta | En el HTML solo se pueden usar referencias a propiedades y métodos del componente; la lógica va en archivos `.js` (que ya es la regla de §2.4) |
| B | Agregar `'unsafe-eval'` a `script-src` | Se puede escribir cualquier expresión en el HTML | Debilita la protección contra XSS |

**Decidido (2026-12-15): opción A → [ADR-015](decisiones/ADR-015-alpine-csp-y-csp-estricta.md).** Probado con el código real: la lista funciona con la CSP activa y sin bloqueos en la consola.

## 7. Configuración (variables de entorno)

`.env.example`:
```
NODE_ENV=development
PORT=3000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=task_manager
DB_PASSWORD=
DB_NAME=task_manager
JWT_SECRET=cambiar_por_una_cadena_larga_y_aleatoria
JWT_EXPIRES_IN=2h
SESION_MAXIMA=12h
CSRF_SECRET=otra_cadena_larga_y_aleatoria_distinta_al_jwt
MANTENIMIENTO=false
REGISTRO_ABIERTO=true
DEMO_ACTIVA=false
DEMO_DURACION=2h
DEMO_MAXIMO_ACTIVAS=50
DEMO_POR_IP=5
```

- `src/config/env.js` carga `.env` con `process.loadEnvFile()` (ADR-018; si no hay archivo, usa las variables del sistema), las valida y detiene la app con un mensaje claro si falta alguna obligatoria (`DB_USER`, `DB_NAME`). Valores por defecto: `DB_HOST=127.0.0.1`, `DB_PORT=3306`.
- **Usuario de la base con permisos mínimos** (estándar de seguridad): la app nunca se conecta con `root` (`env.js` lo rechaza). En local, `database/usuario-app.sql` crea `task_manager@localhost` con `SELECT, INSERT, UPDATE` sobre `task_manager` (sin `DELETE`: la eliminación es lógica, ADR-010; sin `CREATE`/`ALTER`/`DROP`: la estructura la crea un administrador con `schema.sql`) y además `DELETE` sobre `task_manager_test` para vaciar tablas en las pruebas. La copia con la contraseña real se hace como `*.local.sql`, que Git ignora. En Hostinger la base y su usuario se crean en hPanel.
  - *(1.29, ADR-022)* La limpieza de demos necesita `DELETE` sobre `sesiones_pomodoro`, `tareas` y `usuarios`. **Los permisos no se cambiaron:** sin ese permiso, la limpieza falla, lo registra y no borra nada. Antes de encender la demo en Hostinger, Eduar decide cómo darlo; la recomendación es solo sobre esas tres tablas, nunca sobre `log_accesos` (ver ADR-022).
- *(1.31, ADR-024)* `JWT_EXPIRES_IN` es cuánto dura la sesión **sin uso** (2 h) y `SESION_MAXIMA` (nueva, por defecto `12h`, hasta 7 días; menor que `JWT_EXPIRES_IN` no arranca) el tope desde el inicio de sesión. El JWT lleva `{ sub, ini, iat, exp }`; cada petición con sesión lo renueva (`renovarSesion()` en `helpers/sesion.js`, llamada por `autenticar`) como mucho una vez por minuto, con el mismo `ini` y `exp = min(ahora + JWT_EXPIRES_IN, ini + SESION_MAXIMA)`. La cookie `csrf_token` se vuelve a poner con el mismo valor y la misma duración. La demo no se renueva (su token no lleva `ini`).
- La cookie `token` debe durar lo mismo que el JWT (`maxAge` calculado a partir de `JWT_EXPIRES_IN`; desde 1.31, de lo que le queda al token renovado). Si la cookie durara más, el navegador enviaría un token ya vencido; si durara menos, la sesión se cerraría antes de tiempo.
- **Registro cerrado (1.25, ADR-023):** `REGISTRO_ABIERTO=false` cierra `POST /auth/registro` (403). Si la variable falta, `env.js` la toma como `false` en producción y `true` en local y en las pruebas, para que olvidarla en Hostinger deje el registro cerrado. Cualquier valor distinto de `true` o `false` detiene el arranque.
- **Demo (1.27, RF-54):**
  - `DEMO_ACTIVA` (`true`/`false`) está **apagada si falta, en todos los entornos**.
  - `DEMO_DURACION`: número y unidad, de 5 minutos a 24 horas; por defecto 2 h.
  - `DEMO_MAXIMO_ACTIVAS`: entero de 1 a 1000; por defecto 50.
  - `DEMO_POR_IP`: entero de 1 a 100; por defecto 5 por hora.
  - Un valor inválido detiene el arranque y dice qué corregir. Las duraciones usan la misma función que `JWT_EXPIRES_IN` (`leerDuracion`).
  - *(1.28)* La cookie y el JWT de una demo duran `DEMO_DURACION`, no `JWT_EXPIRES_IN`: vencen a la misma hora que la cuenta (`iniciarSesion(res, usuario, segundos)`).
  - *(1.29)* Con `DEMO_ACTIVA=true`, `server.js` también programa la limpieza de las demos vencidas (al arrancar y cada 15 minutos). Con `false` no corre.

## 8. Manejo de errores

- Express 5 captura automáticamente los errores de funciones `async` en rutas y los envía al middleware de errores (en Express 4 había que hacerlo a mano).
- `no-encontrado.js` responde 404 en formato JSON a rutas de API inexistentes (405 si la ruta existe pero el método no); las rutas web inexistentes muestran `public/errores/404.html` con estado 404 (`paginas-error.js`, después de `express.static` y de la API). Un error 500 en una ruta web muestra `public/errores/500.html`, sin detalles técnicos; en la API sigue siendo JSON. Excepción (ADR-016): una ruta de la API que no existe, pedida por el navegador (`Accept: text/html`), muestra la página 404.
- `manejar-errores.js` traduce errores conocidos (JSON mal formado → 400, cuerpo mayor a 1 MB → 413, duplicado `ER_DUP_ENTRY` → 409) y el resto a 500, siempre con `responderError`. El detalle técnico va solo al log del servidor.
- **Operaciones simultáneas (1.26, §4.6):** los errores de MariaDB **1020** (`ER_CHECKREAD`, la fila cambió después de leerla) y **1213** (`ER_LOCK_DEADLOCK`) responden **409** «Otra operación cambió estos datos al mismo tiempo. Intenta de nuevo.». Se reconocen por `errno`, como el CHECK (4025). La transacción ya se deshizo (`ROLLBACK`), así que repetir la operación funciona. Se registran en el log igual que un 500: si se repiten, hará falta reintentar en el servidor. Otros errores de bloqueo, como 1205 (espera agotada), siguen en 500.
- **Modo mantenimiento (etapa 9):** con `MANTENIMIENTO=true`, `mantenimiento.js` (después de helmet y compression, antes que todo lo demás) responde 503 a todo: la página `errores/503.html` a las personas y JSON "Estamos mejorando el sistema. Vuelve en unos minutos." a la API, con `Retry-After: 600` y `Cache-Control: no-store`. Solo deja pasar `/css`, `/img` y `/fonts`, que usa la propia página. Se activa en las variables de la Web App y reiniciando (§12.2). *(1.33)* Con `MANTENIMIENTO=true`, `server.js` tampoco programa la limpieza de demos («Limpieza de cuentas demo en pausa mientras dure el mantenimiento.»): mientras se aplica una migración nada debe tocar la base. Vuelve al reiniciar con `false`.
- **Base de datos no disponible (etapa 6):** si MySQL está apagado, rechaza la contraseña o la base no existe (`ECONNREFUSED`, `ETIMEDOUT`, `ER_ACCESS_DENIED_ERROR`, `ER_BAD_DB_ERROR`…), la API responde **503** "El servicio no está disponible en este momento…" y el detalle va al log; `GET /api/v1/salud` hace `SELECT 1` y también responde 503. Al arrancar, `server.js` revisa la base (`revisarBase()` en `config/db.js`) y escribe en la consola qué corregir; no se detiene, porque el pool se conecta solo cuando MySQL vuelve.
- **Limpieza de demos (1.29, ADR-022):** corre fuera de toda petición, así que no hay cliente a quien responder. Si falla (1213, sin permiso de `DELETE`, la base apagada, una llave foránea), `borrarVencidas()` hace `ROLLBACK` y `limpiarDemosVencidas()` lo registra con `registrarError` (método `LIMPIEZA`, ruta «cuentas demo vencidas») y devuelve `{ error }` **sin lanzarlo**: el servidor sigue y la siguiente vuelta, 15 minutos después, lo intenta de nuevo.
- **Base de datos incompatible (1.26, §4.6):** si la base es MySQL, una MariaDB anterior a 10.11.8, no tiene `innodb_snapshot_isolation` o la conexión no quedó en `ON`, `revisarCompatibilidad()` lo explica en la consola al arrancar y el servidor **se detiene** (código 1): a diferencia de una base apagada, esperar no lo arregla.
- **Implementado en la etapa 3:** `exigirJson` (415), `noEncontrado` (404 y 405 con la cabecera `Allow`) y `manejarErrores` (400 por JSON mal formado, 413, 415 por codificación y 500 genérico). El 500 guarda el detalle con `registrarError` en `storage/logs/errores-AAAA-MM-DD.log` (una línea JSON con fecha, método, ruta, mensaje y stack; **nunca el cuerpo de la petición**, que podría traer contraseñas) y lo muestra en la consola solo en desarrollo.
- `server.js` maneja el error de `app.listen` (p. ej. `EADDRINUSE`, puerto ocupado). En Express 5, `app.listen(puerto, fn)` llama a `fn` **también cuando falla** y le pasa el error como primer argumento. Si no se revisa, se imprime un falso "Servidor funcionando" y el proceso termina en silencio (fue la causa del problema del 2026-12-01). **Implementado en la etapa 1:** muestra el motivo y termina con código 1.
- **Cierre ordenado (1.33, `helpers/cierre.js`):** Hostinger manda `SIGTERM` al reiniciar o desplegar la Web App; en la terminal, Ctrl+C manda `SIGINT`. `server.js` atiende las dos con `process.once` (una segunda señal cierra en seco). En orden: `server.close()` deja de aceptar conexiones; `closeIdleConnections()` cierra las keep-alive sin petición, ahora y cada 100 ms mientras terminan las que están en curso; la limpieza de demos deja de programarse y se espera la vuelta que esté corriendo (para no cerrar la base en medio de su transacción); `pool.end()`; salida con código 0. Si algo se cuelga, a los **10 s** se cortan las conexiones (`closeAllConnections()`) y sale con código 1, sin cerrar la base a medias.
- En el frontend, `api.js` convierte cualquier respuesta de error en un mensaje para el toast. **Etapa 7:** un 401 lleva a `errores/401.html` ("Tu sesión expiró" + "Iniciar sesión"); un 403 pide `GET /auth/me` (que repone el token CSRF) y reintenta una vez; si vuelve a fallar, lleva a `errores/403.html`. El login y el registro no siguen esta regla: su 401 o 409 se muestra en el formulario.
- **Páginas privadas (etapa 7, `paginas-privadas.js`):** se revisan en el servidor antes de entregar el HTML, con `Cache-Control: no-store`. `/` sin cookie → 303 a `login.html`; con un token vencido o alterado → se borra la cookie y se responde la página 401 con estado 401.

## 9. Estrategia de pruebas

| Nivel | Herramienta | Qué se prueba |
|---|---|---|
| Manual | `docs/api.http` (extensión REST Client de VS Code), Thunder Client o curl | Cada endpoint mientras se desarrolla |
| Integración | `node:test` + `supertest` | Registro, login, CRUD, propiedad de tareas, validaciones (criterios de aceptación de `02-srs.md`) |
| Navegador | Pruebas manuales guiadas | Flujos completos de la interfaz frente a los mockups |
| Accesibilidad | Checklist de la guía de diseño + Lighthouse (Chrome) | Contraste, teclado, foco, etiquetas |

- Base de datos de pruebas separada: `task_manager_test`.
- Script: `"test": "node --test --test-concurrency=1"`. Sin argumentos de archivos, Node busca solo los `*.test.js` (e ignora `node_modules`). **No usar `node --test tests/`**: desde Node 21 los argumentos son patrones de archivos y una carpeta no se acepta (comprobado en Node 24.21: la prueba falla).
- **Uno tras otro (`--test-concurrency=1`):** Node corre cada archivo en su propio proceso y, por defecto, varios a la vez. Como todos usan la misma base y cada uno la vacía al empezar, en paralelo se borraban datos entre sí (comprobado: 14 fallos). En serie la suite tarda unos 20 s.
- **`tests/ayudas/preparar.js`** (el `bootstrap.php` de PHPUnit): pone `DB_NAME=task_manager_test` y `NODE_ENV=test` **antes** de cargar la app (con `import()` dinámico), así el `.env` no puede llevar las pruebas a la base real; `limpiarBase()` comprueba `SELECT DATABASE()` antes de borrar. Crea los usuarios directo en la base (hash de costo 4) para no gastar el límite de registros, y `entrar()` devuelve un cliente que guarda las cookies y envía `X-CSRF-Token`, como `api.js`.
- **El límite de intentos** se prueba en su propio archivo: el contador vive en la memoria del proceso y así empieza en cero.
- **Requisitos para correrlas:** el `.env` local (la contraseña de la base y los secretos) y la base `task_manager_test` con sus tablas (README). No tocan `task_manager`.
- **El navegador** (RF-30 a RF-34, RF-36) sigue con pruebas guiadas: no forma parte de `npm test`.
- **Pomodoro (iteración 11):** las pruebas no esperan 25 minutos. Para «adelantar el reloj», mueven el `inicio` de la sesión en la base de pruebas (`UPDATE sesiones_pomodoro SET inicio = NOW() - INTERVAL 3 HOUR`) y comprueban el cierre con 1500 s. El «uno solo aunque haya dos pestañas» se prueba lanzando dos inicios a la vez con `Promise.all` y comprobando que uno recibe 201 y el otro 409. La exportación se prueba leyendo los bytes de la respuesta: el BOM, el `;`, las comillas y el `'` delante de `=`, `+`, `-` y `@`. La barra, el aviso y la sincronización entre pestañas, con pruebas guiadas en el navegador.
  - **Exportación (1.24, `exportar.test.js`):** lee los bytes y los vuelve a leer con un lector de CSV con las reglas de Excel (`;`, comillas, `""`, saltos de línea entre comillas). Comprueba el encabezado aprobado; la coma decimal; **la suma de Minutos y Horas frente a los segundos exactos** (cada valor de 1 s a 2 h se aleja como máximo 0,3 s y 0,18 s; 12 × 25 min suman 300,00 min y 5,0004 h); **una sesión que cruza la medianoche** (fecha del día en que empezó, «Hora de fin» 00:15:00, fuera del rango del día siguiente, `fin` del 22 en el JSON); **títulos con `;`, comillas, tildes y salto de línea** en su columna; **fórmulas con espacios antes** (`  =1+1`, escrito directo en la base porque la API quita los espacios de los extremos); Pendiente, Completada y Eliminada; solo los tiempos propios; el vencido cerrado antes y el en curso fuera; y los 400 y 401 en JSON, sin `Content-Disposition`. `frontend-exportar.test.js` comprueba que el modal da **los mismos textos** que el validador del servidor. **En el navegador y en Excel** (2026-12-26): Chrome sin cabeza a 360 × 640 y en escritorio, descarga real del CSV y del JSON, y el CSV abierto en Excel 16 es-CO por COM con la configuración regional (como el doble clic).
  - **Cierre de vencidos antes de sumar o exportar (RN-09):** con un pomodoro «abandonado» hace 3 horas y sin llamar antes a `/pomodoros/activo`, `GET /tareas/{uuid}` ya trae los 1500 s en `tiempo_invertido_segundos`; `GET /pomodoros` y `/pomodoros/exportar` lo incluyen como `completado` con 1500 s.
  - **Ciclo (RN-12):** con 3 completados hoy, el siguiente es `numero_en_ciclo = 4` y al completarlo trae `descanso_minutos = 15`; el siguiente vuelve a 1. Un completado con `inicio` de ayer no cuenta, y los interrumpidos tampoco.
  - **Configuración (1.20, ADR-021):** prioridad tarea > usuario > fábrica; «Solo esta tarea» no cambia las demás; «Todas mis tareas» respeta las que tienen valores propios y quita los de la tarea desde la que se abrió; un 409 al iniciar no deja la configuración guardada; los límites (0, 121, 2,5, texto, el ciclo en 1 y en 11) responden 400 sin crear la sesión; **cambiar la configuración con un pomodoro en curso no mueve su `fin_planeado`**; el cierre de un vencido con 50 min usa 3000 s; y el ciclo con dos tareas de ciclos 4 y 2 da el ejemplo de ADR-021. Las pruebas que hoy usan 1500 s y el ciclo de 4 siguen valiendo con los valores de fábrica. **En la base** (script de verificación sobre `task_manager_test`): el CHECK rechaza cada caso con **una sola** columna vacía (4 casos por tabla), cada valor fuera de rango (0, 121, 61, el ciclo en 1 y en 11) y acepta las cuatro vacías y las cuatro llenas; las sesiones de antes de la migración quedan con 300, 900 y 4. `restablecer` deja las cuatro columnas de la tarea en NULL.
  - **Zona horaria (RNF-23, §4.5):** `exportar.test.js` corre con `process.env.TZ = "UTC"`; un archivo aparte (`zona-horaria.test.js`) repite lo esencial con `Asia/Tokyo`, porque cada archivo de pruebas es un proceso propio. *(Comprobado en la 1.19: Node 24 sí aplica un cambio de `process.env.TZ` en caliente; `sesion-pomodoro.test.js` cambia a `Asia/Tokyo` dentro del mismo archivo.)*
  - **Concurrencia forzada (1.26, §4.6), `concurrencia.test.js`:** dos peticiones lanzadas con `Promise.all` pueden cruzarse o no. Aquí el cruce se fuerza:
    1. la prueba abre su propia transacción y bloquea la fila que las dos necesitan;
    2. lanza las peticiones **una por una**, cada una cuando ve la anterior detenida en `information_schema.PROCESSLIST` (el usuario de la app ve sus propias conexiones sin el permiso PROCESS);
    3. suelta el bloqueo, y MariaDB atiende primero a la primera.

    Cada caso con orden se prueba en los dos órdenes, y ninguna respuesta puede ser 500. Casos: completar dos veces, eliminar dos veces, completar e iniciar, terminar y completar, iniciar guardando la configuración general e iniciar otra tarea, y registro con el mismo correo (con y sin una tercera inserción que se deshace). Corrido 5 veces seguidas sin fallas; cada corrida dio el mismo resultado.
  - **Limpieza de demos (1.29, ADR-022):**
    - `limpieza-demos.test.js` carga la app con `DEMO_ACTIVA=true` y llama a la limpieza a mano.
    - **Qué borra:** solo las demos vencidas hace 5 min 10 s y 3 h, con sus 16 tareas (también una eliminada) y sus 11 pomodoros (también uno en curso). Quedan iguales una cuenta real con tarea y pomodoro, una inactiva, una demo vigente, una vencida hace 4 min 50 s y una vencida hace un día con otro correo. `log_accesos` sigue. Una segunda vuelta no borra nada.
    - **Fallos:** una llave foránea a mitad de camino (un pomodoro de otra cuenta en una tarea de la demo) deshace también lo ya borrado; un 1213 y un «sin permiso de DELETE» simulados hacen `ROLLBACK` sin `COMMIT`; una base apagada de verdad (puerto 1). En los cuatro, el error queda en `storage/logs/` y la función no lo lanza. Los permisos no se cambiaron para probarlo.
    - **Cuándo:** no se cruza consigo misma; con `false` no corre; al arrancar y cada 15 minutos (relojes simulados de `node:test`); un proceso que solo la programó termina solo (`unref()`); con la app cargada no corre sola, y solo `server.js` la llama.
    - **Una sola puerta:** busca `DELETE … FROM` y `TRUNCATE` en cada archivo de `src/` y falla si aparece fuera de `models/demo.model.js`. Se comprobó que falla de verdad con un `DELETE` agregado a `tarea.model.js`. También revisa que los tres `DELETE` del modelo tengan las tres condiciones.
    - **Concurrencia (`concurrencia.test.js`):** la limpieza se detiene con un bloqueo en su primer `DELETE` y, en otro caso, en el último, ya con pomodoros y tareas borrados sin confirmar. Mientras espera, la demo vencida pide `/auth/me`, `/tareas`, `/pomodoros/activo` y `POST /tareas` y recibe 401 «La demo terminó…» **sin esperar**. La cuenta real crea una tarea e inicia un pomodoro (201). Al final no queda nada de la demo, su cookie recibe 401 «Tu sesión no es válida…» y `log_accesos` sigue. 5 corridas seguidas sin fallas.
  - **Cierre ordenado (1.33), `cierre.test.js`:** un servidor HTTP real en un puerto libre. Una petición lenta en curso se responde completa mientras una conexión nueva recibe `ECONNREFUSED`; una conexión keep-alive, libre o con una petición en curso, no hace esperar (sin el barrido de 100 ms el cierre tardaba 6 s); se espera la vuelta de la limpieza antes de cerrar la base; con una petición colgada, a los 300 ms (el máximo de la prueba) sale con 1 y la conexión recibe `ECONNRESET`; una segunda señal no repite el cierre. Además arranca `src/server.js` de verdad contra `task_manager_test` y le manda `SIGTERM` con `process.emit` (Windows no entrega señales a otro proceso): sale con 0 y lo dice en la consola.
  - **Errores de la base:** un CHECK que falla en MariaDB llega con `errno` **4025**, pero `mysql2` le pone el `code` de MySQL `ER_INNODB_AUTOEXTEND_SIZE_OUT_OF_RANGE`, que es otro error. Las pruebas y el código lo reconocen por `errno`, nunca por `code`.
  - **Pie fijo (RF-48):** prueba guiada en DevTools a 360 × 640 con un pomodoro en curso: bajar hasta el final y comprobar que la última tarea y la paginación se ven completas, y recorrer la lista con Tab sin que el foco quede debajo de la barra.

## 10. Scripts de npm (`package.json`)

```json
{
  "type": "module",
  "main": "src/server.js",
  "scripts": {
    "dev": "node --watch-path=src src/server.js",
    "start": "node src/server.js",
    "demo:local": "node scripts/demo-local.js",
    "test": "node --test --test-concurrency=1",
    "sonidos": "node scripts/generar-sonidos.js"
  }
}
```

**`npm run demo:local`** *(1.30)*: prueba la demo en local sin tocar el `.env`. Escribe en `process.env` `PORT=3001`, `NODE_ENV=development`, `DEMO_ACTIVA=true`, `REGISTRO_ABIERTO=false`, `MANTENIMIENTO=false` y `DB_NAME=task_manager_test` **antes** de cargar la app (`process.loadEnvFile()` no pisa variables que ya existen: el `.env` pone el usuario, la contraseña y los secretos, pero no la base). Luego pregunta a MariaDB `SELECT DATABASE()` y, si la configurada o la conectada no es `task_manager_test`, termina con código 1 sin abrir el puerto. Con `npm run demo:local -- 6m` cada demo dura 6 minutos (el aviso de los 5 minutos sale enseguida). Solo la base de pruebas: la demo borra cuentas (ADR-022) y el usuario de `task_manager` no tiene `DELETE`.

## 11. Integraciones externas

| Servicio | Para qué | Autenticación | Qué pasa si falla |
|---|---|---|---|
| — | Ninguna en esta versión | — | — |

GitHub y Hostinger son herramientas de desarrollo y despliegue, no integraciones en tiempo de ejecución.

## 12. Entornos y despliegue

### 12.1 Local
1. `npm install`
2. Instalar MariaDB 10.11.8 o superior (§4.6), crear la BD con `database/usuario-app.sql` y ejecutar `database/schema.sql` (desde la etapa 6).
3. Copiar `.env.example` a `.env` y completarlo.
4. `npm run dev` → `http://localhost:3000`.

### 12.2 Producción (Hostinger)
**Guía paso a paso** *(1.34)*: [`despliegue-hostinger.md`](despliegue-hostinger.md), con las variables, la primera instalación, las actualizaciones, la vuelta atrás y la verificación. Lo de abajo es el resumen.

El plan de Hostinger **admite Web Apps Node.js** (confirmado el 2026-12-05). Las apps se crean desde hPanel como Web App, importando un repositorio de GitHub o subiendo los archivos.

| Tema | Local | Producción |
|---|---|---|
| `NODE_ENV` | development | production |
| Puerto | 3000 (o `PORT`) | El que asigne Hostinger en `PORT` |
| HTTPS | No | Sí (RNF-05) |
| Cookie `secure` | No | Sí (RNF-04) |
| `trust proxy` | No hace falta | `1` (§6) |
| Errores | Con detalle | Sin stack (RNF-07) |

Pasos previstos (se confirmarán en la etapa 9 contra el panel real):
1. Crear la base de datos de producción en hPanel (MariaDB 12.3; revisar `@@collation_database`, §4.6) y ejecutar `schema.sql`.
2. Crear la Web App Node.js, conectar el repo `Eduar1981/task-manager-web` y elegir la versión de Node 24 (confirmar disponibilidad: PA-05).
3. Configurar el comando de inicio (`npm start`) y las variables de entorno de producción (`NODE_ENV=production`, datos de BD, `JWT_SECRET` y `CSRF_SECRET` nuevos, `MANTENIMIENTO=false`).
   - **Para una actualización con cambios en la base** *(orden corregido en 1.34)*: respaldo → `MANTENIMIENTO=true` y reiniciar → migración → desplegar el código nuevo **sin quitar el mantenimiento** → `MANTENIMIENTO=false` y reiniciar → verificar. Detalle, motivo del orden y vuelta atrás en [`despliegue-hostinger.md`](despliegue-hostinger.md) §4.2.
4. Verificar que la app activa `trust proxy` en producción.
5. Asignar el subdominio **`enfoque.shonnatech.com`** (decidido el 2026-12-29, con el nombre nuevo de la app) desde la Web App y activar SSL. El repositorio sigue siendo `task-manager-web`; el antiguo `tareas.shonnatech.com` ya se eliminó (iteraciones, etapa 9) y no se vuelve a usar.
6. Verificar `GET /api/v1/salud` y el flujo completo en el navegador.
7. Programar el cron de depuración de `log_accesos` (más de 12 meses, §4.4). **Pendiente (1.35): el script todavía no existe.** Necesitará `DELETE` sobre `log_accesos` (el usuario de la app no lo tiene) y un cron de Hostinger; ver §15.
8. Registrar la subida en `despliegues.md` y crear la etiqueta Git de la versión.

## 13. Decisiones de diseño registradas

Cada decisión tiene su ADR en `decisiones/`. Los antiguos códigos D-01 a D-09 corresponden a ADR-001 a ADR-009.

| ADR | Decisión | Estado |
|---|---|---|
| [ADR-001](decisiones/ADR-001-es-modules.md) | ES Modules en lugar de CommonJS | Aceptada |
| [ADR-002](decisiones/ADR-002-sql-directo-sin-orm.md) | SQL directo con `mysql2`, sin ORM | Aceptada |
| [ADR-003](decisiones/ADR-003-frontend-alpine-fetch.md) | Frontend con HTML + CSS + Alpine.js + Fetch | Aceptada |
| [ADR-004](decisiones/ADR-004-jwt-en-cookie-httponly.md) | JWT en cookie httpOnly | Aceptada |
| [ADR-005](decisiones/ADR-005-herramientas-integradas-de-node.md) | `node --watch` y `node:test` en lugar de nodemon y Jest | Aceptada |
| [ADR-006](decisiones/ADR-006-un-solo-servidor.md) | Un solo servidor para la API y el frontend | Aceptada |
| [ADR-007](decisiones/ADR-007-sin-htmx-en-v1.md) | Sin HTMX en la versión 1 | Aceptada |
| [ADR-008](decisiones/ADR-008-recursos-locales-sin-cdn.md) | Alpine, fuentes e iconos locales (sin CDN) | Aceptada |
| [ADR-009](decisiones/ADR-009-logica-alpine-en-archivos-js.md) | Lógica de Alpine en `.js` con `Alpine.data()` | Aceptada |
| [ADR-010](decisiones/ADR-010-eliminacion-logica-de-tareas.md) | Eliminación lógica de tareas, sin restaurar en la v1 | Aceptada (2026-12-09) |
| [ADR-011](decisiones/ADR-011-api-segun-estandar-shonna.md) | La API sigue el estándar de APIs REST de Shonna Tech | Aceptada (2026-12-09) |
| [ADR-012](decisiones/ADR-012-solo-registro-de-accesos.md) | Registro de accesos sí, auditoría de cambios no (excepción) | Aceptada (2026-12-09) |
| [ADR-013](decisiones/ADR-013-fechas-de-la-tarea.md) | Fecha de inicio obligatoria, fecha fin estimada y fecha real de cierre | Aceptada (2026-12-09) |
| [ADR-014](decisiones/ADR-014-token-csrf.md) | Token CSRF además de la cookie SameSite=Strict | Aceptada (2026-12-09), se implementa en la etapa 7 |
| [ADR-015](decisiones/ADR-015-alpine-csp-y-csp-estricta.md) | Alpine versión CSP con una CSP estricta (sin `'unsafe-eval'` ni estilos en línea) | Aceptada (2026-12-15) |
| [ADR-016](decisiones/ADR-016-pagina-404-para-navegadores-en-la-api.md) | Página 404 para personas en rutas de la API que no existen (negociación por `Accept`) | Aceptada (2026-12-17) |
| [ADR-017](decisiones/ADR-017-service-worker-pagina-sin-conexion.md) | Service Worker "red primero" para la página "Sin conexión" | Aceptada (2026-12-17) |
| [ADR-018](decisiones/ADR-018-loadenvfile-en-lugar-de-dotenv.md) | `process.loadEnvFile()` de Node en lugar de `dotenv` | Aceptada (2026-12-19) |
| [ADR-019](decisiones/ADR-019-tiempo-del-pomodoro-en-el-servidor.md) | El tiempo del pomodoro lo lleva el servidor: inicio guardado, cierre del vencido al leerlo y un solo activo por usuario con índice único | Propuesta (2026-12-21), pendiente de aprobar con el mockup |
| [ADR-021](decisiones/ADR-021-configuracion-del-pomodoro.md) | Duraciones del pomodoro configurables por tarea y por usuario: columnas en `tareas` y `usuarios`, prioridad tarea > usuario > fábrica, copia en la sesión y ciclo con contador del día | Aceptada (2026-12-24) |
| [ADR-020](decisiones/ADR-020-exportacion-de-tiempos-como-archivo.md) | Exportación de tiempos como archivo descargable (excepción al formato `{ ok, datos }`), CSV con BOM, coma decimal y protegido contra fórmulas | Aceptada (2026-12-26) |
| [ADR-022](decisiones/ADR-022-borrado-de-cuentas-demo-vencidas.md) | Borrado físico de las cuentas demo vencidas, con sus tareas y pomodoros: la única excepción a la eliminación lógica | Aceptada (2026-12-29) |
| [ADR-023](decisiones/ADR-023-registro-cerrado-por-variable.md) | Registro de cuentas cerrado por una variable de entorno, cerrado por defecto en producción | Aceptada (2026-12-28) |
| [ADR-024](decisiones/ADR-024-sesion-renovada-con-el-uso.md) | La sesión se renueva con el uso (2 h sin uso, tope de 12 h desde el inicio); la página la renueva mientras corre un pomodoro o un descanso; la demo no | RNF-26 |
| [ADR-025](decisiones/ADR-025-mantenimiento-por-variable.md) | Modo mantenimiento con la variable `MANTENIMIENTO` y reinicio, no con archivo bandera (excepción al estándar de despliegue §5.1) | Aceptada (2026-12-29) |
| [ADR-026](decisiones/ADR-026-despliegue-desde-la-rama-produccion.md) | Despliegue desde la rama `produccion`, que solo recibe etiquetas de `main` (excepción al estándar de despliegue §1) | Aceptada (2026-12-29) |

## 14. Trazabilidad

| RF | Módulo | Tablas | Rutas / endpoints |
|---|---|---|---|
| RF-01 a RF-03 | AUTH | usuarios | POST `/api/v1/auth/registro` |
| RF-04 a RF-06 | AUTH | usuarios, log_accesos | POST `/api/v1/auth/login` |
| RF-07 | AUTH | log_accesos | POST `/api/v1/auth/logout` |
| RF-08 | AUTH | usuarios | GET `/api/v1/auth/me` |
| RF-10 | TAREAS | tareas | POST `/api/v1/tareas` |
| RF-11, RF-12, RF-18, RF-19, RF-25, RF-26 | TAREAS | tareas | GET `/api/v1/tareas?completada=&buscar=&orden=&dir=&pagina=&por_pagina=` |
| RF-13 | TAREAS | tareas | GET `/api/v1/tareas/{uuid}` |
| RF-14, RF-15 | TAREAS | tareas | PATCH `/api/v1/tareas/{uuid}` |
| RF-16 | TAREAS | tareas (`estado`) | DELETE `/api/v1/tareas/{uuid}` |
| RF-17 | TAREAS | tareas | Todas las rutas con `{uuid}` (`WHERE uuid = ? AND usuario_id = ? AND estado = 'activo'`) |
| RF-20 a RF-24 | VAL | — | POST y PATCH `/api/v1/tareas`, POST `/api/v1/auth/*` (`validators/`) |
| RNF-19 | AUTH | log_accesos | Login, logout, middleware `autenticar` |
| RF-30 | UI | — | `login.html`, `registro.html` |
| RF-31 a RF-34, RF-36 | UI | — | `index.html` + `js/componentes/` |
| RF-35 | UI | — | `js/api.js` (401 → `login.html`) |
| RF-13 (tiempo invertido) | TAREAS | tareas, sesiones_pomodoro | GET `/api/v1/tareas/{uuid}` |
| RF-16, RN-11 | TAREAS | tareas, sesiones_pomodoro | DELETE y PATCH `/api/v1/tareas/{uuid}` (terminan el pomodoro en curso) |
| RF-40, RF-41 | POMO | sesiones_pomodoro, tareas | POST `/api/v1/tareas/{uuid}/pomodoros` |
| RF-42, RF-43, RF-45 | POMO | sesiones_pomodoro | GET `/api/v1/pomodoros/activo` |
| RF-44 | POMO | sesiones_pomodoro | POST `/api/v1/pomodoros/{uuid}/terminar` |
| RF-46, RF-47, RNF-21 | POMO | sesiones_pomodoro, tareas | GET `/api/v1/pomodoros`, GET `/api/v1/pomodoros/exportar` (`helpers/csv.js`, `helpers/tiempos.js`); `js/componentes/exportar-tiempos.js`, `js/utilidades/exportar.js` |
| RF-48, RF-49, RF-52, RNF-22, RNF-24 | UI | — | `js/componentes/pomodoro.js`, `exportar-tiempos.js`, `utilidades/alertas.js`, `utilidades/reloj-fondo.js`, `public/sonidos/`, `sw.js` |
| RN-12 (ciclo) | POMO | sesiones_pomodoro | Activo, iniciar y terminar (`numero_en_ciclo`, `pomodoros_por_ciclo`, `descanso_minutos`) |
| RF-50, RF-51, RN-13 (configuración) | POMO | tareas, usuarios, sesiones_pomodoro | GET `/api/v1/tareas/{uuid}/configuracion-pomodoro`, POST `/api/v1/tareas/{uuid}/pomodoros` (cuerpo opcional), `config/pomodoro.js`, `pomodoro.validator.js`, `js/componentes/tomar-tiempo.js` |
| RF-53 | AUTH | — | GET `/api/v1/configuracion`; POST `/api/v1/auth/registro` (403); `exigir-registro-abierto.js`; `js/componentes/auth.js` |
| RF-55 a RF-57 | AUTH | — | POST `/api/v1/auth/demo`; `exigir-demo-activa.js`; `limitar-intentos.js` (`limitarDemo`); `auth.controller.demo`; `config/demo.js`; `tareas.controller.crear` (30 tareas) |
| RF-58, RN-16 | AUTH | usuarios, tareas, sesiones_pomodoro (no `log_accesos`) | Sin ruta: `helpers/limpieza-demos.js` (programada por `server.js`), `models/demo.model.js` (ADR-022) |
| RF-59 | UI | — | `login.html`, `registro.html`, `index.html`; `js/componentes/auth.js` (`botonDemo`), `sesion.js`, `demo.js`; `js/utilidades/demo.js`; `api.js` (modo demo); `scripts/demo-local.js` |
| RNF-23 (zona horaria) | POMO | sesiones_pomodoro | `config/db.js` (sesión y `mysql2` en −05:00), `helpers/fechas.js`, resumen y exportar |
| RNF-25 (base exigida) | — | — | `config/db.js` (`innodb_snapshot_isolation = ON` en cada conexión, `revisarCompatibilidad()`), `server.js` (§4.6) |

## 15. Preguntas abiertas

| ID | Pregunta | Opciones | Afecta |
|---|---|---|---|
| ~~PA-02~~ | ~~Formato de la API~~ | **Resuelta (2026-12-09):** estándar de APIs completo → ADR-011 | §5 |
| PA-05 | ¿La Web App de Hostinger ofrece Node.js 24? | — | §12.2, R-06 |
| PA-16 | **Pendiente (anotado el 2026-12-29):** script que borre los registros de `log_accesos` con más de 12 meses, para un cron de Hostinger. Por decidir: con qué usuario corre (el de la app no tiene `DELETE`) y cada cuánto. Puede esperar a después de la primera subida: la tabla tarda meses en llegar a esa edad | Script en `scripts/` + cron / procedimiento manual en phpMyAdmin cada mes | §4.4, §12.2, RNF-19 |
| ~~PA-13~~ | ~~Token CSRF~~ → **Resuelta (2026-12-09):** sí, token firmado (ADR-014). Texto original: **Token CSRF.** El estándar de APIs §6 pide un token CSRF en las peticiones que modifican datos cuando la sesión va en una cookie. El SDD confía en `SameSite=Strict` + API solo JSON, que ya bloquea CSRF en los navegadores actuales. ¿Se agrega el token? | **A.** Agregar el token CSRF (cumple el estándar; un poco más de código en `api.js` y un middleware). **B.** Solo `SameSite=Strict` y registrar la excepción como ADR | §6, etapa 7 |

PA-01 y PA-04 (resueltas → ADR-010 y ADR-012) están en `02-srs.md` §9.
