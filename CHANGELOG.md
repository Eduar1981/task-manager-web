# Changelog — task-manager-web

Todos los cambios importantes del proyecto se registran aquí.
Formato: [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). Versionado: [SemVer](https://semver.org/lang/es/).

## [Sin publicar]

### Documentación — Excepciones al estándar de despliegue (2026-12-29)

- **ADR-025:** el modo mantenimiento se queda con la variable `MANTENIMIENTO` y un reinicio, no con el archivo bandera del estándar (§5.1). Un archivo subido a mano desaparecería al desplegar el código nuevo desde GitHub, en medio de la actualización. Consecuencia: nadie entra a probar durante el mantenimiento; el arranque se comprueba en el log.
- **ADR-026:** se despliega desde la rama `produccion`, que solo recibe etiquetas de `main` con `git merge --ff-only`, no desde `main` como pide el estándar (§1): `main` es la rama de trabajo.
- **Pendiente anotado (SDD PA-16):** el script que borra los registros de `log_accesos` con más de 12 meses, para un cron de Hostinger. Falta decidir con qué usuario corre, porque el de la app no tiene `DELETE`.
- SDD 1.35 (§4.4, §12.2, §13, §15), `despliegue-hostinger.md` e iteraciones los enlazan.

## [1.0.0] - 2026-12-29

Primera versión para producción (Hostinger, `https://enfoque.shonnatech.com`). Aún sin etiqueta Git: se crea al desplegar.

- **La app se llama «Enfoque»** y tiene logo nuevo (guía 1.21).
- **Lista para producción:** MariaDB exigida (10.11.8 o superior), registro cerrado por variable, demo con cuenta temporal (apagada por defecto), sesión que se renueva con el uso, cierre ordenado con SIGTERM y guía de despliegue (`docs/despliegue-hostinger.md`).
- `package.json` en **1.0.0** (`/api/v1/salud` la informa). `npm test`: 537 de 537. `npm audit`: 0 vulnerabilidades.

### Revisión final antes de la 1.0.0 (2026-12-29)

#### Cambiado
- **Panel del login en escritorio** (pedido de Eduar, guía 1.21): «Tus tareas y tu tiempo, en un solo lugar.» y debajo «Organiza lo que tienes que hacer y mide cuánto te toma, con pomodoros.». Comprobado a 1024 y 1280 px de ancho (también con 600 y 720 de alto): dos líneas cada uno, dentro del panel y sin scroll.
- El logo «anillo de enfoque» y la demo quedan aprobados en pantalla por Eduar (guía 1.21).

#### Corregido
- **En mantenimiento, la limpieza de demos ya no corre.** Con `MANTENIMIENTO=true` las peticiones recibían 503, pero la limpieza seguía borrando demos vencidas cada 15 minutos (con `DEMO_ACTIVA=true`), también mientras se aplicaba una migración. Ahora `server.js` no la programa y lo dice en la consola; vuelve al reiniciar con `false`. Prueba con el servidor real en `limpieza-demos.test.js`.
- `database/usuario-app.sql` decía `CAMBIA_ESTA_CLAVEs` (con una «s» de más, desde la etapa 6). Ahora dice `CAMBIA_ESTA_CLAVE`, el mismo marcador que piden sus instrucciones y el README.

#### Agregado
- **Guía de despliegue en Hostinger** (`docs/despliegue-hostinger.md`, SDD 1.34):
  - las 17 variables de entorno, sin valores, con qué pasa si falta cada una;
  - la primera instalación, las actualizaciones con y sin cambios en la base, la vuelta atrás, la verificación posterior y los pendientes;
  - **orden corregido del modo mantenimiento:** respaldo, mantenimiento, migración, código nuevo todavía en mantenimiento, abrir y verificar. El anterior no pedía respaldo ni decía cuándo subir el código;
  - el aviso de `bcrypt` al instalar con npm 11 (no impide nada: trae versiones compiladas para `linux-x64`);
  - `repositorio.test.js` comprueba que la guía y `.env.example` tengan todas las variables que lee `env.js`.
- **Cierre ordenado con SIGTERM** (`helpers/cierre.js`, SDD 1.33):
  - Hostinger manda SIGTERM al reiniciar o desplegar, y Ctrl+C manda SIGINT;
  - el servidor deja de aceptar conexiones, termina las peticiones en curso (también las de keep-alive), detiene la limpieza de demos esperando la vuelta en curso y cierra el pool;
  - con un máximo de 10 s: después corta las conexiones y sale con código 1;
  - `programarLimpiezaDemos()` devuelve ahora un `detener()` que espera la vuelta en curso;
  - prueba `cierre.test.js` (9), con un servidor HTTP real y con `src/server.js` arrancado contra `task_manager_test`.
- **Comprobado: quien abre «/» sin haber entrado nunca llega al login**, no a «Tu sesión expiró». Ya funcionaba (`paginas-privadas.js`: sin cookie `token`, 303 a `login.html`); se revisó con curl y en Chrome con un perfil nuevo, sin cookies ni Service Worker. La página 401 solo sale con una cookie de sesión vencida o alterada. Prueba nueva en `seguridad.test.js`: con búsqueda en la URL y con solo la cookie CSRF.
- **Caché del Service Worker:** se revisó y sigue en v8 a propósito. La v8 entró en el mismo commit que cambió el logo, el favicon, `estilos.css` y la página sin conexión, y desde entonces ninguno de los archivos que guarda cambió (el panel del login no se guarda). Prueba nueva `service-worker.test.js`: guarda la huella (SHA-256) de esos archivos por versión y falla si alguno cambia sin subir `VERSION`, con el número y la huella que hay que poner.
- Prueba `repositorio.test.js`: `usuario-app.sql` solo trae el marcador; Git no sigue `.env`, `*.local.sql`, registros ni respaldos `.bak`; `.env.example` no trae secretos.

### Cambiado — La app se llama «Enfoque» y tiene logo nuevo (2026-12-29)

Decisión de Eduar: la app pasa a llamarse **Enfoque** y se publicará en `enfoque.shonnatech.com`. Guía 1.20, SRS 1.19, SDD 1.32.

#### Cambiado
- **Nombre visible «Enfoque»** donde «Tareas» era la app:
  - cabecera, títulos de pestaña («Mis tareas · Enfoque», «18:42 · Enfoque») y pie («Enfoque · por Shonna Tech»);
  - login, registro («Prueba Enfoque sin crear una cuenta.»), las seis páginas de error, metadatos y textos para lector de pantalla («Enfoque, ir al inicio», «Logo de Enfoque»).
- **No cambian** «Mis tareas», «Nueva tarea» ni lo que habla de tareas, y tampoco el repositorio, las bases, las rutas de la API, las variables, las cookies, las claves de `localStorage` y `sessionStorage` ni el nombre de la caché del Service Worker.
- **Logo «anillo de enfoque»:** un anillo abierto con un punto en el centro, en blanco sobre el mismo cuadrado terracota (`#B23A1E`). Reemplaza la «T» con visto en `img/logo.svg` (cabecera, login y registro en móvil, páginas de error, aviso del sistema) y en el panel de login y registro en escritorio.
- **El logo nunca se anima ni se usa como indicador de carga** (guía §1.3).
- **«Cerrar sesión» va sin icono en el celular** (menos de 640 px), como ya iba «Salir de la demo»: «Enfoque» es 15 px más ancho que «Tareas» y el botón se partía en dos líneas a 360 px. Desde 640 px lleva su icono.
- `sw.js` v8: guarda también el favicon para la página sin conexión (y la nueva `estilos.css`).
- SDD §12.2: el subdominio de producción es `enfoque.shonnatech.com`.

#### Agregado
- `img/favicon.svg`: el mismo anillo dibujado más grande dentro del fondo (unos 27 de 32 px), para que se lea a 16 px. Lo usan todas las páginas.
- Prueba `frontend-marca.test.js` (26): el nombre en las nueve páginas, que no quede «Tareas» como nombre, que lo de tareas no cambie, el logo y el favicon, «Cerrar sesión» sin icono en el celular y que el logo no se anime. En total pasan 518.

### Corregido — La sesión se renueva con el uso (2026-12-29)

Error real que encontró Eduar: la sesión vencía a las 2 h fijas del inicio de sesión y un ciclo de pomodoros de fábrica dura 130 min; lo sacó de la app en pleno descanso largo. Decisión en ADR-024. Sin migración.

#### Cambiado
- **La sesión vence tras 2 h sin uso y como máximo 12 h después del inicio de sesión:**
  - el JWT guarda la hora del inicio (`ini`), firmada; un token anterior usa su `iat`;
  - cada petición con sesión la renueva (`renovarSesion()`, llamada por `autenticar`), como mucho una vez por minuto y nunca pasado el tope;
  - la cookie `csrf_token` se renueva con el mismo valor (las otras pestañas lo siguen usando); si falta, se entrega una nueva, una sola vez;
  - pasado el tope, el 401 dice «Tu sesión llegó a su tiempo máximo. Inicia sesión de nuevo.» y `log_accesos` lo anota.
- **Mientras corre un pomodoro o un descanso, la página la renueva sola** (`utilidades/sesion-viva.js`): el reloj del pomodoro, que late también en segundo plano, pide `GET /auth/me` si lleva 10 minutos sin hablar con el servidor.
- **La demo nunca se renueva:** vence con su cuenta.
- **Si aun así vence, al volver a entrar se regresa a la misma pantalla** (`utilidades/volver.js`): la lista con su búsqueda, filtros, orden y página. Solo para el mismo usuario y solo rutas de la app; «Cerrar sesión» la olvida. El pomodoro y el descanso siguen en su tiempo.

#### Agregado
- Variable `SESION_MAXIMA` (por defecto `12h`; menor que `JWT_EXPIRES_IN` no arranca). `.env.example` y README.
- Pruebas con reloj simulado:
  - `sesion-renovada.test.js` (18): ciclo de 130 min, pomodoro de 120 min, 2 h sin uso, tope de 12 h, demo, CSRF, token sin `ini` y el pomodoro que sigue al volver a entrar;
  - `frontend-volver.test.js` (6): la pantalla a la que se vuelve.

  En total pasan 492.

#### Revisado
- En Chrome, con un servidor de pruebas y la sesión de 1 minuto: la sesión venció con una búsqueda en la lista y, al entrar de nuevo, volvió a la misma búsqueda. Sin errores de JavaScript en la consola.

#### Documentación
- **ADR-024.** ADR-004: nota.
- `02-srs.md` 1.18: RNF-26. `03-sdd.md` 1.31: §2.4, §7 y §13. `api.md` 1.17.

### Iteración 9 — Demo, paso 5: interfaz de la demo (2026-12-29)

Pedido por Eduar el 2026-12-29, después de aprobar el paso 4. **Sin commit hasta que Eduar la pruebe.** La demo sigue apagada en local (`task_manager` no tiene `DELETE`); se prueba con `npm run demo:local` contra `task_manager_test`.

#### Agregado
- **«Probar la demo»** (secundario) en el inicio de sesión y en el registro cerrado, solo con la demo encendida:
  - ayuda «Sin correo ni contraseña. Una cuenta solo para ti, que se borra en 2 horas.», con la duración de la configuración;
  - al pulsarlo se deshabilita y dice «Creando tu demo…»; los errores 409, 429 y 503 salen ahí mismo;
  - con el registro cerrado, el panel de escritorio dice «Prueba Tareas sin crear una cuenta.».
- **Banda de la demo** (`componentes/demo.js`), fija arriba: «Estás en la demo. No escribas datos reales. Todo se borra a las 3:45 p. m.», más corta en el celular. Faltando 5 minutos cambia a advertencia, con otro icono, y lo anuncia una vez al lector de pantalla. Cuenta con el reloj del servidor. Los avisos bajan lo que mide la banda y la barra del pomodoro sigue abajo.
- **«Salir de la demo»** reemplaza a «Cerrar sesión» y pide confirmar: «Si sales, no podrás volver a esta demo.».
- **«La demo terminó»**: al llegar la hora o con un 401, con «Probar otra demo» y «Volver al inicio». No se cierra con Esc ni con clic por fuera.
- **`npm run demo:local`** (`scripts/demo-local.js`): puerto 3001, demo encendida, registro cerrado y solo `task_manager_test` (comprobado con `SELECT DATABASE()`; si es otra base, no arranca). No toca el `.env`.
- `GET /configuracion` agrega `demo_duracion_segundos` (`null` con la demo apagada).
- Pruebas: `frontend-demo.test.js` (20) y `demo-local.test.js` (4). En total pasan 468.

#### Cambiado
- `api.js`: en una cuenta demo, un 401 abre «La demo terminó» en vez de la página 401; `/auth/me` devuelve también el desfase con el reloj del servidor.
- `registro.html`: `x-data` pasa a `<body>` para que el panel también cambie.
- El logo de la cabecera ya no se parte cuando el botón de la derecha es más largo.
- `sw.js` v7 (cambió `estilos.css`).

#### Revisado
- Chrome a 360, 768 y 1280 px, con teclado y sin errores de JavaScript en la consola. Con la demo apagada, login, registro y la lista son **iguales píxel a píxel** al último commit.

#### Documentación
- `04-guia-diseno.md` 1.19: «Probar la demo», banda, «Salir de la demo», «La demo terminó», orden del foco y P-13.
- `02-srs.md` 1.17: RF-59. `03-sdd.md` 1.30: §2.4, §3, §5, §10 y §14. `api.md` 1.16. README: `npm run demo:local`.

### Iteración 9 — Demo, paso 4: borrado de las demos vencidas (2026-12-29)

Decidido por Eduar el 2026-12-29 (ADR-022), que aprobó también los pasos 2 y 3. Solo servidor: sin interfaz todavía. **No se cambiaron permisos**: el usuario de la app sigue sin `DELETE` en `task_manager`.

#### Agregado
- **ADR-022:** las cuentas demo vencidas se borran de verdad, con sus pomodoros y sus tareas. Es la única excepción a «nunca `DELETE`» (ADR-010).
- **`models/demo.model.js` (`borrarVencidas()`)**, el único archivo de `src/` con `DELETE`:
  - la hora de corte sale una sola vez de `SELECT NOW() - INTERVAL 5 MINUTE`, sin leer tablas;
  - en una transacción borra `sesiones_pomodoro`, `tareas` y `usuarios`, en ese orden;
  - cada `DELETE` exige `es_demo = 1`, `vence_en` anterior al corte y el correo `demo-%@demo.invalid`;
  - `STRAIGHT_JOIN` desde `usuarios` (índice `idx_usuarios_demo`): no bloquea filas de cuentas reales;
  - `log_accesos` no se borra.
- **`helpers/limpieza-demos.js`:**
  - corre solo con `DEMO_ACTIVA=true`, al arrancar y cada 15 minutos; la programa `server.js`, nunca `app.js`;
  - no se cruza consigo misma;
  - el reloj va con `unref()`, así que no impide que el proceso se cierre;
  - si falla (1213, sin permiso, la base apagada), se deshace todo, se registra en `storage/logs/` y espera la siguiente vuelta, sin detener el servidor.
- **`limpieza-demos.test.js`** (18 pruebas):
  - qué borra y qué deja intacto (cuenta real con tareas y pomodoros, inactiva, demo vigente, vencida hace menos de 5 minutos);
  - los fallos con rollback y su registro;
  - cuándo corre;
  - una prueba que falla si hay un `DELETE` en `src/` fuera del modelo de la demo.
- **`concurrencia.test.js`**: la limpieza detenida a mitad de camino mientras la demo vencida y una cuenta real hacen peticiones (2 casos). En total pasan 444 pruebas.

#### Documentación
- `02-srs.md` 1.16: RF-58 y RN-16.
- `03-sdd.md` 1.29: §3, §4.4, §4.6, §7, §8, §9, §13 y §14.
- `api.md` 1.15: el 401 de una demo ya borrada.
- ADR-010: nota de la excepción. `.env.example`: el permiso que necesita la limpieza.

### Iteración 9 — Demo, paso 3: «Probar la demo» en el servidor (2026-12-28)

Sigue la propuesta aprobada por Eduar el 2026-12-28. Solo servidor: sin limpieza ni interfaz todavía.

#### Agregado
- **`POST /api/v1/auth/demo`**: crea la demo «Visitante» con sus datos de ejemplo en una transacción y deja la sesión iniciada (201).
  - La cookie y el JWT vencen a la misma hora que la cuenta (`DEMO_DURACION`): `iniciarSesion()` acepta la duración.
  - Con una demo vigente en la sesión responde 200 con la misma cuenta; con una cuenta real, 409.
  - La contraseña es un secreto al azar (bcrypt, costo 12) que se descarta.
  - Registra el evento nuevo `demo_creada` en `log_accesos` (la columna es VARCHAR, no hace falta migración).
- **Apagada por defecto:** con `DEMO_ACTIVA=false` responde 403 antes de todo (`exigir-demo-activa.js`).
- **Solo JSON aunque no haya cuerpo** (`exigirTipoJson`, 415), para que otro sitio no pueda crear una demo en el navegador del visitante.
- **Límites:**
  - 5 demos creadas por hora por IP (`DEMO_POR_IP`): contador en memoria y conteo de `demo_creada` en la base, que sobrevive a un reinicio. 429 «Ya creaste varias demos. Espera N minutos.» con `Retry-After`.
  - 50 demos vigentes (`DEMO_MAXIMO_ACTIVAS`): 503 «La demo está llena en este momento. Intenta en unos minutos.».
  - 30 tareas por demo, contando las eliminadas: 409 en `POST /tareas`.
  - Sin `FOR UPDATE`: con peticiones simultáneas pueden pasarse por 1 o 2.
- **Datos de ejemplo** (`config/demo.js`): 8 tareas, entre ellas «Revisar el presupuesto del mes» (vencida), y 5 pomodoros de 25 min en días anteriores.
- **`GET /configuracion` agrega `demo_activa`**.
- **`demo.test.js`** (19 pruebas) y **`demo-limites.test.js`** (3); `auth.test.js` prueba que viene apagada. En total pasan 424 pruebas.

#### Documentación
- `02-srs.md` 1.15: RF-55 a RF-57 y RN-15.
- `03-sdd.md` 1.28: §3, §5, §6, §7 y trazabilidad.
- `api.md` 1.14: `POST /auth/demo`, `/configuracion` y el 409 de `POST /tareas`.

### Iteración 9 — Demo, paso 2: la cuenta demo (2026-12-28)

Eduar migró `task_manager` el 2026-12-28 y probó la app; desde ahí el código ya lee `es_demo` y `vence_en`. Sigue la propuesta de la demo aprobada ese día. Sin limpieza ni interfaz todavía.

#### Agregado
- **Variables `DEMO_ACTIVA`, `DEMO_DURACION`, `DEMO_MAXIMO_ACTIVAS` y `DEMO_POR_IP`**:
  - por defecto: apagada, 2 h, 50 y 5;
  - la demo está apagada si la variable falta, en todos los entornos;
  - un valor inválido detiene el arranque con el motivo;
  - documentadas en `.env.example`.
- **`usuario.crearDemo()`:** crea la cuenta «Visitante», con su correo `demo-…@demo.invalid`, sus tareas y sus pomodoros de ejemplo, en **una transacción**.
  - `vence_en` lo calcula la base.
  - Es la única función que escribe `es_demo = 1`; `crear()` escribe 0 de forma explícita.
  - También `contarDemosVigentes()`, `tarea.crearDeEjemplo()`, `tarea.contarTodas()` y `sesiones.crearDeEjemplo()`.
- **`config/demo.js`:** el nombre, el dominio, el correo inventado y el máximo de 30 tareas.
- **Una demo vencida recibe 401** «La demo terminó. Puedes empezar otra desde la página de inicio.» en cualquier ruta con sesión, aunque el JWT siga vigente. Se borran las cookies y se registra `sesion_expirada` con el detalle «demo vencida».
- **El login nunca entra a una demo** (`AND es_demo = 0`).
- **El registro rechaza `@demo.invalid`** (400 en `correo`).
- **`GET /auth/me` agrega `es_demo` y `vence_en`**.
- **`cuenta-demo.test.js`**, 13 pruebas. `auth.test.js` espera los campos nuevos de `/auth/me`. En total pasan 401 pruebas.

#### Documentación
- `02-srs.md` 1.14: RF-54 y RN-14 nuevos.
- `03-sdd.md` 1.27: §3, §4.2 y §7.
- `api.md` 1.13: registro, login y `/auth/me`.

### Iteración 9 — Preparación para Hostinger: MariaDB exigida e innodb_snapshot_isolation (2026-12-28)

La base de Hostinger es MariaDB 12.3.4, que trae `innodb_snapshot_isolation` en ON; la local 10.11 la trae en OFF. Lo aprobó Eduar el 2026-12-28.

#### Cambiado
- **Cada conexión fija `SET SESSION innodb_snapshot_isolation = ON`**, junto a `time_zone` (`config/db.js`). Es de sesión, nunca `GLOBAL`. Así local y Hostinger se comportan igual, y un error 1020 nuevo aparece primero en las pruebas.
- **La app exige MariaDB 10.11.8 o superior y no funciona con MySQL** (RNF-25). Al arrancar, `revisarCompatibilidad()` revisa la versión y la variable. Si no sirven, escribe qué pasa y qué versión exige, y el servidor se detiene.

#### Agregado
- **409 para operaciones simultáneas.** Los errores 1020 (`ER_CHECKREAD`) y 1213 (`ER_LOCK_DEADLOCK`) responden 409 «Otra operación cambió estos datos al mismo tiempo. Intenta de nuevo.», sin detalles técnicos, en vez de 500. Se reconocen por `errno` y se registran en el log.
- **4 pruebas en `errores.test.js`:**
  - un 1020 real y un 1213 real, provocados en `task_manager_test`, responden 409;
  - en una página también es 409;
  - un 1205 sigue en 500.

  Sin el cambio, fallan las tres de 409.
- **`concurrencia.test.js`**, 11 pruebas que fuerzan el cruce:
  - la prueba bloquea la fila que las peticiones necesitan;
  - las lanza una por una, cada una cuando ve la anterior detenida en `PROCESSLIST`;
  - suelta el bloqueo, y MariaDB atiende primero a la primera.

  Los casos con orden se prueban en los dos órdenes:
  - completar dos veces;
  - eliminar dos veces;
  - completar e iniciar;
  - terminar y completar;
  - iniciar guardando la configuración general e iniciar otra tarea;
  - registro con el mismo correo, con y sin una tercera inserción que se deshace.

  Corrido 5 veces seguidas: 11 de 11, con el mismo resultado en cada corrida. Ninguna respuesta es 500.
- **Hallazgo: interbloqueo entre terminar y completar o eliminar la tarea.** Pedían los bloqueos de la sesión (la fila y su índice) en orden contrario: si `terminar` llegaba primero, MariaDB lo deshacía (1213). **Corregido** (aprobado por Eduar el 2026-12-28):
  - `terminar` lee el `tarea_id` antes de abrir la transacción;
  - dentro, bloquea primero la tarea y después la sesión, y vuelve a comprobar que siga en curso;
  - las respuestas no cambian.
- **4 pruebas** reemplazan las 2 de terminar y completar: terminar con completar y con eliminar, en los dos órdenes, con resultados exactos. Revisan el log: ningún 1213 ni 1020. 5 corridas seguidas: 13 de 13. En total pasan 379 pruebas.
- **Hallazgo: `cerrarVencidos` tomaba los bloqueos en orden contrario.** Con un pomodoro vencido y su tarea completada o eliminada al mismo tiempo, `GET /pomodoros/activo` o iniciar otra tarea recibían 409 «Intenta de nuevo» (1213). **Corregido** (aprobado por Eduar el 2026-12-28):
  - busca el vencido sin transacción, y solo si hay uno la abre;
  - bloquea primero la tarea y después la sesión, con el mismo ayudante que `terminar` (`cerrarConBloqueos`);
  - si otra petición ya lo cerró, sigue normal, sin error.
- **9 pruebas más:**
  - las cuatro combinaciones (activo o iniciar otra tarea, con completar o eliminar), en los dos órdenes;
  - `activo` sin vencido no espera ningún bloqueo.

  5 corridas seguidas: 22 de 22, y ningún 1213 ni 1020 nuevo en las rutas del pomodoro. El único 1213 es el de la prueba de los tres correos, a propósito. En total pasan 388 pruebas.
- **Hallazgo: tres inserciones del mismo correo**, si la primera se deshace, terminan en interbloqueo (1213). La que pierde recibe 409 «Intenta de nuevo» en vez del mensaje del correo; nunca 500.
- **`compatibilidad-base.test.js`**, 11 pruebas:
  - versiones que sirven (10.11.8, 11.4, 12.3) y que no (10.11.7, 10.6, MySQL);
  - variable que falta, conexión en OFF y otro error de la base, con una base simulada;
  - cuatro conexiones a la vez, todas en ON y en −05:00;
  - el código nunca usa `SET GLOBAL`.

#### Comprobado antes del cambio
- Las 351 pruebas ya pasaban con la variable en ON, puesta desde fuera de la app.
- Con dos conexiones a la vez en MariaDB 10.11.19, ninguna ruta de la app recibe 1020. Solo lo recibe un `SELECT` normal seguido de bloquear o cambiar una fila que otro cambió, y la app no hace eso (SDD §4.6).
- Charset y collation: las cuatro tablas y las 18 columnas de texto están en `utf8mb4_unicode_ci`. `schema.sql`, las migraciones y `usuario-app.sql` las fijan en todo.

#### Documentación
- `03-sdd.md` 1.26: §1, §3, §4.2 (`es_demo` y `vence_en`), nueva §4.6, §8, §12 y §14.
- `02-srs.md` 1.13: entorno de operación y RNF-25 nuevo.
- `api.md` 1.12: el 409 por operaciones simultáneas.
- `README.md`: requisitos y stack.

### Iteración 9 — Preparación para Hostinger, paso 2: migración de cuentas demo (2026-12-28)

SQL aprobado por Eduar el 2026-12-28. Ningún código lee todavía las columnas nuevas: primero Eduar respalda y migra `task_manager`.

#### Agregado
- **Migración `2026-12-28-cuentas-demo.sql`** en `usuarios`:
  - las columnas `es_demo` (`TINYINT(1)`, 0 por defecto) y `vence_en` (`DATETIME`, nula);
  - la regla `chk_usuarios_demo`: una cuenta real nunca vence, una demo siempre vence;
  - el índice `idx_usuarios_demo (es_demo, vence_en)`.

  Las cuentas que ya existen quedan como reales. Se puede aplicar dos veces seguidas.
- **Reversión `2026-12-28-cuentas-demo_revertir.sql`.** Si queda alguna cuenta demo, se detiene sin cambiar nada (`SIGNAL 45000`): quitar las columnas haría pasar una demo por cuenta real. Nunca se ejecuta con `mariadb --force`.
- **`schema.sql`** trae las mismas columnas, la regla y el índice.
- **Ensayo en una base desechable `test_*`**, con la estructura anterior (MariaDB 10.11.19):
  - migrar dos veces dio la misma estructura;
  - la regla rechaza los dos casos inválidos;
  - la reversión se detuvo con una demo y no cambió nada;
  - sin demos, la reversión devolvió la estructura y los datos de antes;
  - migrar otra vez dio la misma estructura;
  - `usuarios` de `schema.sql` es idéntica a la migrada.

  La base desechable se borró al terminar.
- **Aplicada en `task_manager_test`** por Eduar, como administrador; el usuario de la app sigue sin ALTER ni INDEX. Sus cuatro tablas son idénticas a las de `schema.sql`, y las 351 pruebas pasan.

### Iteración 9 — Preparación para Hostinger, paso 1: registro cerrado por variable (2026-12-28)

Decisiones de Eduar del 2026-12-28 para publicar: rama `produccion` para desplegar (`main` sigue siendo la de trabajo), registro cerrado en producción con una variable y, en los pasos siguientes, una demo con cuenta temporal por visitante.

#### Agregado
- **Variable `REGISTRO_ABIERTO`** (`true` o `false`, ADR-023, RF-53). Con `false`, `POST /api/v1/auth/registro` responde **403** «El registro de cuentas está cerrado en esta versión.», antes del límite de intentos y del validador. Si falta, el registro queda **cerrado en producción** y abierto en local y en las pruebas. Un valor distinto de `true` o `false` detiene el arranque y dice qué corregir.
- **`GET /api/v1/configuracion`**, público: `{ registro_abierto }`. Solo opciones públicas.
- **Pantallas:** con el registro cerrado, `login.html` oculta «¿No tienes cuenta? Regístrate» y `registro.html` muestra «Registro cerrado» sin formulario. Mientras llega la respuesta, el enlace y el formulario esperan ocultos; si la consulta falla, se muestran y el servidor decide. El foco inicial del registro pasa al campo nombre cuando el formulario aparece.
- **12 pruebas nuevas** (`registro-cerrado.test.js` y una en `auth.test.js`). Con el registro cerrado:
  - responde 403, aun con un cuerpo inválido;
  - no crea la cuenta;
  - el sexto intento sigue en 403, no en 429;
  - `/configuracion` responde `false`, y 405 con otro método;
  - una cuenta existente sigue entrando.

  Para el valor por defecto, cargan `env.js` en un proceso aparte y sin `.env`: cerrado en producción, abierto en desarrollo y en pruebas, abierto a propósito con `true`, y que se detiene con un valor inválido.
- **Resultado:** 351 de 351 pruebas pasan.
- **Revisado en Chrome sin cabeza**, con dos servidores contra `task_manager_test` (cerrado y abierto), a 1280 y 390 px:
  - cerrado: sin enlace ni formulario, y el POST directo recibe 403;
  - abierto: todo como antes;
  - sin errores de JavaScript.

#### Documentación
- `02-srs.md` 1.12 (RF-53), `03-sdd.md` 1.25, `api.md` 1.11, `api.http`, `04-guia-diseno.md` 1.18 (estado «Registro cerrado» de P-01 y P-02), ADR-023, `.env.example` y `README.md`.

#### Pendiente
- El panel lateral de `registro.html` sigue diciendo «Crea tu cuenta y empieza hoy» con el registro cerrado. Se ajusta cuando esa pantalla reciba el botón «Probar la demo».

### Ajuste de los avisos, guía 1.17 (después de la 0.9.0; aprobado el 2026-12-28)

#### Cambiado
- **Toasts centrados desde tableta** (pedido de Eduar el 2026-12-28). En laptop y PC (desde 1024 px) salen centrados arriba, debajo de la cabecera, con **272 px** de ancho (antes 320 px, a la derecha). No tapan «Nueva tarea» y quedan a unos 4 px de «Exportar tiempos» sin taparlo; centrados a 320 px le tapaban 20 px.
- **Tableta (640 a 1023 px), elegido por menos tapado:** también centrados y de 272 px. A la derecha tapaban «Exportar tiempos» entero (176 × 44 px); centrados no lo tocan desde 700 px y, entre 640 y 699 px, rozan como máximo 16 px de su margen izquierdo, antes del icono. A la izquierda tapaban el título «Mis tareas».
- En el celular no cambian. Siguen igual: 4 s, ✕, máximo 3, y el clic pasa a la página fuera del aviso.
- `sw.js` v6, para que el navegador no siga con el `estilos.css` guardado en caché.
- **Medido** en Chrome sin cabeza contra `task_manager_test` a 360, 640, 700, 768, 1023, 1024, 1280 y 1920 px, con el saludo y con «Descargaste 12 sesiones en tiempos-….csv.»: desde 1024 px, 0 px de botones tapados. Con 3 avisos y un pomodoro en curso, ninguno toca la barra ni la tarjeta, y el clic al lado y entre avisos llega a la página. Sin errores de JavaScript.

## Versiones anteriores (0.1.0 a 0.9.0)

### Iteración 11 — Pomodoro (versión 0.9.0, 2026-12-28; iniciada el 2026-12-21)

- **Orden decidido por Eduar:** 11 (pomodoro) → 10 (documentación final) → 9 (Hostinger). El pomodoro, que estaba planeado como «versión 1.1» después de publicar, se hace ahora en local y lleva la versión 0.9.0.

#### Versión 0.9.0 (cerrada el 2026-12-28)
- `package.json` en **0.9.0** (`/api/v1/salud` la informa).
- Eduar autorizó el cierre el 2026-12-28; se marcó en `docs/iteraciones.md` (1.17) y en la bitácora del plan.
- `npm test`: **339 de 339** (289 de antes + 41 de `exportar.test.js` + 7 de `frontend-exportar.test.js` + 2 de `frontend-avisos.test.js`).
- **Alarma en segundo plano, lo que de verdad se probó:** Eduar confirmó el 2026-12-28 que funciona en su uso real. Se comprobó leyendo la base real (solo lectura, transacción `READ ONLY`): ese día hay un pomodoro **completado de 1500 s**, de 09:24:17 a 09:49:17 (hora de Colombia). El 2026-12-26 hubo uno completado de 1500 s, un descanso de 300 s y pruebas de 60 s. **No hay ninguna sesión de 7 min**: la mención anterior a una «prueba real de 7 min» se quitó de este archivo y de `iteraciones.md`.

#### Cambiado (lugar de los avisos, guía 1.16; elegido por Eduar el 2026-12-28)
- Los **toasts**, incluido el saludo, salen **arriba, justo debajo de la cabecera**: a la derecha desde tableta (320 px) y a lo ancho en el celular (16 px a cada lado). Antes salían abajo, encima del pie fijo, y tapaban botones de la lista junto a la barra del pomodoro.
- Regla de Eduar: que tapen lo menos posible. Son angostos, llevan ✕ y **solo el aviso recibe clics** (`pointer-events: none` en el contenedor): alrededor y entre avisos, el clic pasa a la página. **Nunca tapan la barra ni la tarjeta del pomodoro**: el alto disponible termina antes del pie fijo. Mientras duran (4 s) pueden tapar un botón de la página; Eduar lo aceptó frente a un espacio que empuje el contenido.
- Máximo **3** a la vez; el más nuevo va arriba y sale el más viejo (`avisos.js`). El alto de la cabecera se mide con `ResizeObserver` en `--alto-cabecera`, como `--alto-pie`.
- **Verificado** en Chrome sin cabeza contra `task_manager_test`, a 360 × 640 y 1280 × 800, con un pomodoro en curso: ningún aviso toca el pie fijo; un clic al lado del aviso y en el hueco entre dos llega a la página; con 4 avisos quedan los 3 más nuevos; sin errores de JavaScript.
- Pruebas: `tests/frontend-avisos.test.js` (máximo 3 y cierre a los 4 s).

#### Agregado (paso 4, exportación de tiempos; columnas aprobadas por Eduar el 2026-12-26; SRS 1.11, SDD 1.24, guía 1.15, api.md 1.10, ADR-020 aceptada)
- **`GET /api/v1/pomodoros`** (RF-47): sesiones terminadas de un rango de días de Colombia, paginadas, con `meta.total` y `meta.total_segundos`. Sin fechas, del 1 del mes a hoy.
- **`GET /api/v1/pomodoros/exportar`** (RF-46, ADR-020): descarga el archivo CSV o JSON (`tiempos-2026-12-01-a-2026-12-21.csv`), con `Cache-Control: no-store`. Los errores siguen en JSON.
  - CSV con las columnas aprobadas: `Fecha;Hora de inicio;Hora de fin;Minutos;Horas;Tarea;Estado de la tarea;Resultado`.
  - **Coma decimal**, Minutos con 2 decimales y Horas con 4, sin comillas: Excel en español los toma como números. Se redondea con enteros, sin decimales binarios.
  - UTF-8 con BOM, `;`, `\r\n`, textos entre comillas con las internas duplicadas: un `;`, unas comillas o un salto de línea en el título no corren las columnas.
  - Protección contra fórmulas: `'` delante de `=`, `+`, `-` o `@`, **también con espacios antes** (`  =1+1`), y delante de tabulador o retorno de carro.
  - «Fecha» es el día en que empezó la sesión: una de 23:50 a 00:15 sale con ese día y «Hora de fin» 00:15:00.
  - JSON con `duracion_segundos` exacto, más `duracion_minutos` y `duracion_horas` con el mismo redondeo.
  - Cierra antes el pomodoro vencido; incluye las sesiones de tareas completadas y eliminadas; nunca la que está en curso ni las de otro usuario.
- Validador del rango (`validarRangoSesiones`, `validarExportar`): fechas reales, las dos o ninguna, `desde` ≤ `hasta`, máximo 366 días, `formato` csv o json. **Un parámetro desconocido es 400** (`usuario_id` incluido).
- `src/helpers/csv.js` (BOM, `;`, comillas, coma decimal, protección) y `src/helpers/tiempos.js` (cada sesión como fila; CSV y JSON del mismo dato).
- **Modal «Exportar tiempos»** (mockup P-11), con el botón junto a «Mis tareas»:
  - abre del 1 del mes a hoy, con el foco en «Desde»;
  - resumen en vivo: «18 sesiones · 6 h 36 min»;
  - errores al instante con los mismos textos del servidor; sin sesiones, «No hay pomodoros en estas fechas. Prueba con otro rango.» y «Descargar» deshabilitado;
  - descarga con `fetch` + `Blob`; al terminar se cierra y avisa «Descargaste 18 sesiones en tiempos-….csv.»;
  - **sesión vencida:** el aviso sale dentro del modal, con «Iniciar sesión», sin perder las fechas.
- `public/js/utilidades/exportar.js` y `public/js/componentes/exportar-tiempos.js`; en `api.js`, `resumenTiempos()` y `descargarTiempos()`.
- Pruebas: `tests/exportar.test.js` (41) y `tests/frontend-exportar.test.js` (7). Incluyen las que pidió Eduar: la suma de Minutos y Horas frente a los segundos exactos, una sesión que cruza la medianoche, títulos con `;`, comillas, tildes y salto de línea, y fórmulas con espacios antes del signo.
- `docs/api.http`: resumen, exportar y los errores.

#### Cambiado (paso 4)
- ADR-020 pasa a **Aceptada**, con las columnas nuevas (antes: `…;Tarea;Duración;Segundos;Resultado;Estado de la tarea`, la duración como `0:25:00`).
- SRS 1.11 (RF-46, RNF-21), SDD 1.24 (§2.4, §3, §5, §6, §9, ADR, trazabilidad), guía 1.15 (componente «Exportar tiempos»), `api.md` 1.10.
- `sesion-pomodoro.model.js` trae `tarea_completada`, para «Estado de la tarea».
- `api.js`: opción `avisarSesion` para que una pantalla reciba el 401 como error en vez de ir a la página 401.
- `sw.js` v5 (cambió `estilos.css`).
- **Verificado:** `npm test` 337 de 337. En Chrome sin cabeza contra `task_manager_test` (a 360 × 640 y en escritorio): el modal, los errores, el rango vacío, el clic por fuera, Esc, el foco, la descarga real del CSV y del JSON y la sesión vencida, sin errores de JavaScript. **En Excel 16 es-CO** (abierto con la configuración regional, como el doble clic): 19 filas y 8 columnas, fechas, horas, minutos y horas como números, la suma cuadra con los segundos y ninguna celda queda con fórmula. En un CSV de control sin protección, Excel sí ejecutó `=1+1`, `+1+1` y `-1+1`.

#### Agregado (paso 3, interfaz parte B, probada y aprobada por Eduar el 2026-12-26; la alarma en segundo plano, confirmada en uso real el 2026-12-28 con un pomodoro de 1500 s; SRS 1.10, SDD 1.23, guía 1.14)
- **Descansos** (RF-49, RN-10):
  - el aviso «Pomodoro completado» ofrece «Iniciar descanso (5 min)» o «Iniciar descanso largo (15 min)», según el ciclo y la copia de la sesión, y «Ahora no»;
  - la barra pasa a «Descanso · 5 min», con «Después: «Pagar arriendo»», la cuenta regresiva, el color del descanso y «Saltar descanso»;
  - al terminar, el aviso «Descanso terminado» ofrece «Iniciar otro pomodoro» (en la misma tarea, con sus valores) y «Ahora no»;
  - nada arranca solo;
  - el descanso se guarda en `localStorage` y se recupera al recargar; si terminó con la página cerrada, sale «Tu descanso terminó mientras no estabas.»; se borra al cerrar sesión.
- **Alarma** (`utilidades/alertas.js`): una para el fin del trabajo y otra distinta para el fin del descanso.
  - Se repite cada 3 s hasta que respondas, como máximo 30 s.
  - No suena al pulsar «Terminar» ni al saltar el descanso.
  - Las 10 repeticiones se programan de una vez en el reloj del audio, que no se frena en segundo plano.
- **Sonidos propios:** `public/sonidos/fin-trabajo.wav` y `fin-descanso.wav`, creados con ondas seno por `scripts/generar-sonidos.js` (`npm run sonidos`). Sin CDN ni archivos de terceros.
- **Una sola pestaña suena:** compiten por un candado del navegador (`navigator.locks`) y la que gana anota el evento en `localStorage`. Responder en cualquier pestaña calla a todas (`BroadcastChannel`).
- **Sonido bloqueado:** sin un clic previo (por ejemplo, después de recargar), la barra muestra «Sonido bloqueado» y «Activar sonido». Cualquier clic o tecla en la página también lo activa.
- **Modal «Sonido y avisos»** (RF-52), desde el altavoz de la cabecera y de la barra:
  - volumen de 0 a 100 %, «Silenciar las alarmas» y «Probar sonido» (fin del trabajo y fin del descanso);
  - el estado de los avisos del sistema;
  - lo elegido se guarda en este navegador (`tareas:sonido`) y lo ven las demás pestañas.
- **Avisos del sistema:**
  - el permiso se pide solo al pulsar «Activar avisos»;
  - el aviso sale por el Service Worker, una sola vez aunque haya dos pestañas, y se queda hasta que lo atiendas;
  - al pulsarlo, trae la pestaña al frente (`notificationclick` en `sw.js`), y se cierra al responder en la página.
- **Cuenta regresiva en el título de la pestaña:**
  - «18:42 · Tareas» mientras trabajas y «Descanso 4:59 · Tareas» en el descanso;
  - «Pomodoro completado · Tareas» o «Descanso terminado · Tareas» con el aviso abierto.
- **Reloj en un Web Worker** (`utilidades/reloj-fondo.js`, RNF-24): manda un «tic» cada 250 ms (1 s con la pestaña oculta) y la página hace el cálculo de siempre, fin menos ahora.
  - Chrome frena los temporizadores de una pestaña oculta (a uno por minuto después de 5 min), pero no los del worker.
  - En el camino de la alarma tampoco quedan `setTimeout` de la página: el aviso se abre con `queueMicrotask`.
- **Pruebas:** 9 nuevas en `frontend-pomodoro.test.js` (textos del descanso, lectura segura de `localStorage`, volumen, repeticiones y título). Total: **289**.
- Revisado en Chrome contra `task_manager_test`, sin errores en la consola:
  - **Dos pestañas ocultas** (`hidden`) 7,8 min y 11 min: la alarma del trabajo empezó 1,6 s después de `fin_planeado` y la del descanso 0,1 s después del fin; sonó una sola pestaña, salió un solo aviso del sistema, responder en la otra la calló y el título siguió exacto.
  - Chrome automatizado no aplicó en este equipo su freno de un disparo por minuto (el `setInterval` de control no pasó de 8 s), así que se repitió con ese freno **simulado** en la página: el control saltó de 60 en 60 s y las alarmas empezaron a +1,1 s (trabajo) y +0,1 s (descanso).
  - Visible, a 360 × 640 y en escritorio: sonido bloqueado al recargar y «Activar sonido» con Enter, «Sonido y avisos» (volumen con flechas, «Silenciar», «Probar sonido», clic por fuera), «Terminar» sin alarma, descanso completo, recuperar el descanso al recargar, «Saltar descanso», «Iniciar otro pomodoro» y Esc.

#### Corregido (paso 3, interfaz parte B)
- «Te toca un descanso de 1 minutos» → «de 1 minuto» (parte A; solo se veía con un descanso de 1 minuto).
- Encontrado en la revisión en el navegador:
  - **Clic perdido:** al presionar «Saltar descanso» o «Terminar» con el sonido bloqueado, la fila «Sonido bloqueado» desaparecía antes de soltar, el botón se corría y el clic no llegaba. El estado del sonido ahora se publica al soltar.
  - **Foco:** después de «Iniciar descanso» o «Iniciar otro pomodoro», el foco iba a «Nueva tarea» y no a la barra. Chrome envía `close` en el mismo instante del cierre, antes de que se muestre la barra; ahora el foco se devuelve justo después.
  - **«Ahora no» en una pestaña oculta:** el diálogo se cerraba, pero el aviso seguía vivo y la alarma no se callaba en las demás pestañas, porque Chrome demora el evento `close` con la pestaña oculta. «Ahora no» y «Entendido» ahora responden en el store primero, y un `close` atrasado no descarta un aviso nuevo.
  - **Aviso abierto tarde en una pestaña oculta:** `$nextTick` de Alpine usa `setTimeout`, que se frena en segundo plano. El aviso se abre con `queueMicrotask`.

#### Cambiado (paso 3, interfaz parte B)
- **SDD 1.23:** la alarma usa archivos de sonido propios en lugar del sonido sintetizado sin archivo que preveía la 1.17. Eduar pidió sonidos guardados en el proyecto.
- `sw.js` sube a la versión v4 (cambió `estilos.css`). `.gitattributes` marca `*.wav` como binario.

#### Agregado (paso 3, interfaz parte A, probada y aprobada por Eduar el 2026-12-26, commit ea992fb; SRS 1.9, SDD 1.22, guía 1.13)
- **Ojo de la contraseña** en el inicio de sesión y el registro (RF-37):
  - cambia el campo entre oculto y visible sin borrar lo escrito ni mover el cursor;
  - el botón pasa de «Mostrar contraseña» a «Ocultar contraseña», sin `aria-pressed`, y mide 44 × 44 px;
  - al enviar el formulario, la contraseña vuelve a ocultarse;
  - sin JavaScript, el campo sigue siendo `type="password"`.
- **«Tomar tiempo»** en cada tarea pendiente de la lista, en el menú ⋮ y en «Más detalles» (RF-48):
  - en la tarea del pomodoro en curso se cambia por el tiempo restante, que lleva a la barra;
  - en las demás tareas queda con `aria-disabled` y el motivo: en móvil, «Ya tienes uno en curso»; en escritorio, un globo al pasar el ratón o con el foco, que Esc oculta.
- **Modal «Tomar tiempo»** (`tomar-tiempo.js`, RF-50, RF-51):
  - muestra los valores que aplican y de dónde vienen;
  - valida en tiempo real con los límites que manda el servidor;
  - muestra «Solo esta tarea» o «Todas mis tareas» solo si algún valor cambió, y tiene «Restablecer valores» con su texto;
  - el foco empieza en «Iniciar pomodoro»;
  - un 400 marca su campo; con un 409 o un 404 se cierra y la lista se pone al día;
  - en móvil, la cabecera y el pie quedan fijos y solo el cuerpo se desplaza, también con el teclado abierto.
- **Barra del pomodoro**, con la cuenta regresiva, el avance y «Terminar» con su confirmación (RF-44, RF-48):
  - va en un **pie fijo** junto con «Nueva tarea», y su alto real se reserva al final de la lista;
  - en escritorio es una tarjeta de 360 px abajo a la derecha.
- **El temporizador nunca resta segundos:** `restante = fin_planeado − (Date.now() + desfase)`, recalculado cada 250 ms.
  - Se recupera del servidor al cargar la página, al volver a la pestaña y al recuperar la red.
  - Las demás pestañas se enteran por `BroadcastChannel`.
- **Al llegar a cero**, el aviso «Pomodoro completado» (`alertdialog`) dice los minutos y el ciclo de la copia de la sesión. Si el pomodoro venció con la página cerrada, sale un aviso de información: «terminó mientras no estabas».
- **RN-11 en la interfaz:** al eliminar o completar la tarea del pomodoro en curso, la barra desaparece y el aviso dice «Se guardaron los 12 min de su pomodoro.».
- **Cierre de los modales con un clic por fuera** (`utilidades/modales.js`, RF-38). Es un solo escuchador para todos los modales:
  - «Más detalles» y los avisos se cierran;
  - una confirmación se cierra como «Cancelar»;
  - un formulario se cierra solo si no tiene cambios;
  - el clic debe empezar y terminar fuera.
- **Pruebas:** `frontend-pomodoro.test.js` (29) prueba las funciones del navegador sin navegador: el reloj y el desfase, los textos, la validación y el cuerpo del modal, y el clic por fuera. Total: **280**.
- Revisado también en Chrome sin ventana, contra `task_manager_test`, a 360 × 640 y en escritorio, sin errores en la consola. Quedó probado:
  - los botones del modal se ven con 640 px y con 340 px de alto;
  - un pomodoro de 1 min llega a cero y muestra el aviso;
  - el temporizador se recupera al recargar;
  - funcionan «terminó mientras no estabas», el clic por fuera (también al seleccionar adentro y soltar afuera) y el ojo.

#### Cambiado (paso 3, interfaz parte A)
- **SDD 1.22:** al llegar a cero se pide `GET /pomodoros/activo` y no `POST /terminar`. Si el reloj del navegador iba un poco adelantado, «terminar» habría guardado un interrumpido de 1499 s.
- Las funciones puras del pomodoro quedan en `utilidades/pomodoro.js`, en lugar del `tiempo.js` previsto.
- **Guía 1.13:** los dos mockups del modal móvil a 360 × 640 quedan aprobados (Eduar, 2026-12-26). El aviso de la parte A lleva solo «Entendido»; los descansos llegan en la parte B.
- La columna Opciones de la tabla pasa a 208 px, Fechas a 170 y Prioridad a 120 (guía 1.11 y 1.12).
- `sw.js` sube a la versión v3 porque cambió `estilos.css`.

#### Agregado (paso 3, parte 2: modelo y endpoints de la configuración, aprobado por Eduar el 2026-12-26, commit 84f3a14; SDD 1.21, api.md 1.9)
- **`src/config/pomodoro.js`:** los valores de fábrica (25, 5, 15 y 4) y los límites, en un solo lugar.
- **`src/validators/pomodoro.validator.js`:** cuerpo opcional de `POST /tareas/{uuid}/pomodoros`.
  - Acepta `{ configuracion, guardar_en }` o `{ restablecer: true }`.
  - Rechaza con 400 y el campo exacto (`configuracion.trabajo_minutos`: «Escribe un número entero de 1 a 120.»): valores fuera de rango, `"25"` en texto, 2,5, un valor que falta, un `guardar_en` sin `configuracion` o al revés, `restablecer` distinto de `true` y `restablecer` mezclado con `configuracion`.
  - Horas, segundos y cualquier otro campo se ignoran (RN-07).
- **`sesion-pomodoro.model.js`:**
  - `iniciar()` guarda el cambio («Solo esta tarea», «Todas mis tareas» o «Restablecer») y crea la sesión en **una transacción**. Bloquea primero la tarea (`FOR UPDATE`), el mismo orden que eliminar o completar. Si el inicio falla (404, 409 o el índice de «uno en curso»), hace `ROLLBACK` y la configuración queda como estaba.
  - La duración sale de `COALESCE(tarea, usuario, fábrica)` dentro del `INSERT … SELECT`, y la sesión guarda su copia.
  - `configuracion()` lee los valores propios y los generales.
  - El ciclo (RN-12, PA-15 opción A) se calcula en `posicionEnCiclo()`, una función pura: un contador del día en el que cada completado usa su propio ciclo.
- **`GET /api/v1/tareas/{uuid}/configuracion-pomodoro`:** `{ valores, origen, generales, fabrica, limites }`.
- **La sesión en la respuesta** trae `pomodoros_por_ciclo` y, si quedó completada, `descanso_largo`. `descanso_minutos` sale de la copia de la sesión.
- **Pruebas:** `configuracion-pomodoro.test.js` (34) y 1 más en `pomodoro.test.js` (con configuración se aceptan minutos y ciclo, pero nunca horas ni segundos). Total: **251**, estable en 3 corridas seguidas de los archivos del pomodoro.

#### Cambiado (paso 3, parte 2)
- **SDD 1.21:** `GET …/configuracion-pomodoro` agrega `generales`. El modal los necesita para el texto «Vuelve a tus valores generales: 30, 5, 15 y 4.» (ADR-021 §7), y la forma de 1.20 no los traía.
- **Dos pruebas de `pomodoro.test.js` cambiaron**, solo para agregar el campo nuevo `pomodoros_por_ciclo` a la lista exacta de campos que comparan («→ 201 con la sesión en curso…» y «a los 6 min 18 s…»). La prueba «ignora los tiempos que mande el cliente» no cambió.
- Los comentarios del modelo y `api.md` dejan de suponer 25 min: el vencido y «terminar» usan la duración planeada de cada sesión.

#### Agregado (paso 3, parte 1: base de datos de la configuración)
- **Migración `database/migraciones/2026-12-24-configuracion-pomodoro.sql`** y su reversión `…_revertir.sql`. Agrega 4 columnas `pomodoro_*` en `usuarios` y en `tareas`, con `chk_usuarios_pomodoro` y `chk_tareas_pomodoro` («las cuatro o ninguna», con `IS NOT NULL`), y 3 columnas de copia en `sesiones_pomodoro`, con `chk_sesiones_pomodoro_planeado`. Las sesiones guardadas quedan con 300, 900 y 4. Se puede repetir: `ADD COLUMN IF NOT EXISTS`, y las reglas se quitan y se vuelven a crear (MariaDB; avisa que MySQL 8 no lo tiene). La reversión borra la configuración y la copia, pero no los tiempos trabajados.
- **`schema.sql`:** las mismas columnas y reglas, para las bases nuevas.
- Sin cambios de permisos: `SELECT, INSERT, UPDATE` sobre `task_manager.*` cubre las columnas nuevas.
- **Verificada por Eduar en `task_manager_test` (2026-12-24):** se aplica, se repite y se revierte sin errores; 75 de 75 casos con el usuario de la app (cada columna vacía por separado, rangos, copia en la sesión, prioridad y restablecer); `npm test` 216 de 216. Aún no se aplica en la base real.

#### Cambiado (paso 3, segunda vuelta del diseño, aprobada por Eduar el 2026-12-24: ámbito 1.6, SRS 1.8, SDD 1.20, guía 1.12, ADR-021)
- **Aprobado:** el diseño con columnas en `tareas` y `usuarios` (ADR-021 pasa a Aceptada), PA-15 con la opción A y los mockups, con los ajustes de abajo.
- **Corregido el CHECK «las cuatro o ninguna» (revisión de Eduar):** un CHECK acepta la fila cuando su condición da NULL. Sin `IS NOT NULL`, una fila con una sola columna vacía daba «falso OR NULL» = NULL y pasaba. Ahora la segunda rama exige `IS NOT NULL` en las cuatro columnas además de los rangos. Las pruebas cubren por separado cada caso con una sola columna vacía.
- **«Restablecer valores» (RF-51):** si la tarea tiene valores propios, vuelve a los generales (o a los de fábrica, si no hay generales) y, al iniciar, deja sus 4 columnas en NULL (`{ restablecer: true }`). Si no tiene, carga los de fábrica como un cambio normal. El texto dice a cuáles vuelve. El botón se deshabilita cuando no hay nada que restablecer.
- **Modal en móvil:** cabecera fija, cuerpo con desplazamiento y pie fijo con «Iniciar pomodoro» y «Cancelar», siempre visibles, también a 360 × 640 y con el teclado abierto (alto visible con `visualViewport`). Dos mockups nuevos a 360 × 640 (desplazado y con el teclado), por aprobar.
- **«Iniciar» pasa a «Tomar tiempo»** en la lista, el menú ⋮ y «Más detalles»; la columna Opciones pasa a 208 px (siguen 5 columnas).
- **Modal «Tomar tiempo»** (RF-50, RF-51): trabajo 25 (1 a 120 min), descanso 5 (1 a 60), descanso largo 15 (1 a 60) y descanso largo cada 4 pomodoros (2 a 10). Tiene help text y validación en tiempo real y en el servidor, y el foco inicial está en «Iniciar pomodoro». Los cambios se guardan en «Solo esta tarea» (por defecto) o en «Todas mis tareas», y hay un botón «Restablecer valores». Sin inicio automático.
- **Prioridad y copia (RN-13, ADR-021):** tarea > general del usuario > fábrica. Cada sesión guarda una copia de lo que usó, así que cambiar los valores no toca el pomodoro en curso ni las sesiones guardadas. RN-07, RN-09, RN-12, RF-40, RF-43, RF-44 y RF-49 dejan de suponer 25 min y 4 pomodoros.
- **Diseño de base de datos:** 4 columnas `pomodoro_*` que admiten NULL en `tareas` y en `usuarios`, con un CHECK «las cuatro o ninguna»; 3 columnas de copia y un CHECK de rangos en `sesiones_pomodoro`.
- **Ciclo con tareas de ciclos distintos (PA-15, opción A):** un contador del usuario y del día; cada sesión completada usa su propio ciclo, y al llegar a él toca el descanso largo y el contador vuelve a 0.
- **API propuesta:** `GET /tareas/{uuid}/configuracion-pomodoro` y un cuerpo opcional `{ configuracion, guardar_en }` en `POST /tareas/{uuid}/pomodoros`.
- **Ojo de la contraseña:** sin `aria-pressed`; mockups móviles de P-01 y P-02.
- **Lienzo:** los 4 mockups de la lista se actualizaron con «Tomar tiempo»; nuevos el modal (escritorio al abrir y con error, móvil con cambios) y P-01 y P-02 con el ojo.
- La cuenta `prueba@tareas.local` se queda inactiva y no se borra (decisión de Eduar); no tiene tareas, pomodoros ni accesos.

#### Cambiado (paso 3, diseño por aprobar: SRS 1.7 y guía 1.11)
- **Migración aplicada en la base real** `task_manager` (2026-12-24, por Eduar, con respaldo previo verificado). El archivo era el mismo que se probó en `task_manager_test` (sin cambios desde el commit 2acedc2).
- **Botón «Iniciar» visible** en cada tarea pendiente de la lista (RF-48 modificado): en escritorio, junto al ⋮ en la columna Opciones; en móvil, en la tarjeta; 44 px de alto. En la tarea en curso se cambia por el tiempo restante, y en las demás queda deshabilitado (`aria-disabled`) con el motivo. Sigue también en el ⋮ y en «Más detalles».
- **Mostrar u ocultar la contraseña** en el inicio de sesión y el registro (RF-37 nuevo): botón de ojo de 44 px, `aria-label` y `aria-pressed` que cambian, usable con teclado, sin borrar lo escrito.
- Guía de diseño: componentes «Botón «Iniciar» en la lista» y «Campo de contraseña»; anchos de la tabla (Opciones 168 px, Fechas 170 px); orden de tabulación de la fila y del login.
- Lienzo de diseño: 4 mockups nuevos de la lista (sin pomodoro y con uno en curso, en escritorio y móvil), por aprobar. Los aprobados de P-03 y P-09 no cambian.

#### Agregado (paso 2, parte 3: endpoints)
- **`POST /api/v1/tareas/{uuid}/pomodoros`** (iniciar), **`GET /api/v1/pomodoros/activo`** (con `meta.cerrado` si en esa consulta se cerró uno vencido) y **`POST /api/v1/pomodoros/{uuid}/terminar`**. Ninguno lee el cuerpo, así que los tiempos que mande el cliente se ignoran (RN-07). `pomodoros.controller.js` traduce los errores del modelo a 404/409 con los mensajes del SRS.
- **Tiempo invertido en el detalle** (`GET /tareas/{uuid}`): `tiempo_invertido_segundos`, `pomodoros_completados` y `pomodoros_interrumpidos` (RF-13).
- **RN-11 en una transacción:** eliminar o completar una tarea termina su pomodoro en curso en la misma operación. La respuesta trae `meta.pomodoro_terminado`. `tarea.model.js` bloquea la fila de la tarea (`FOR UPDATE`) antes que la sesión: un «iniciar» simultáneo espera y después ve la tarea ya eliminada.
- **Pruebas:** `pomodoro.test.js` (24, por HTTP) y `zona-horaria.test.js` (4, con el proceso en Asia/Tokyo). Total: 216.
- **`api.md` 1.8** con la sección Pomodoro, y peticiones nuevas en `api.http`.

#### Cambiado (paso 2, parte 3)
- `tarea.model.js`: `actualizar()` devuelve `{ tarea, pomodoroTerminado }` e `inactivar()` devuelve `{ pomodoroTerminado }` o `null`. Las dos corren en una transacción.
- La prueba de los campos del detalle incluye los tres del tiempo invertido.
- El mensaje de eliminar o completar sigue igual («Tarea eliminada.», «Tarea completada.»). El texto con los minutos guardados lo arma la interfaz con `meta.pomodoro_terminado` (paso 3).

#### Agregado (paso 2, parte 2: modelo)
- **`src/models/sesion-pomodoro.model.js`:** iniciar (`INSERT … SELECT`; el índice único decide «ya hay uno en curso»), activo, terminar, cerrar vencidos (RN-09), terminar el pomodoro de una tarea dentro de una transacción (RN-11), tiempo invertido (RF-13), resumen paginado y exportación por rango de días de Colombia (RF-46, RF-47). Todos los tiempos salen de `NOW()` en la base. El modelo devuelve `{ sesion }` o `{ error }`, y el controlador decide el código HTTP.
- **Ciclo del descanso largo (RN-12)** calculado al leer, sin guardar nada: cuenta los completados del día en que empezó la sesión.
- **`tests/sesion-pomodoro.test.js`:** 34 pruebas del modelo, sin HTTP. Incluyen dos inicios simultáneos, el cierre del vencido una sola vez, el ciclo, el pomodoro de las 11:50 p. m., ROLLBACK y el proceso en UTC y en Asia/Tokyo. Total: 188 pruebas.
- **`limpiarBase()`** borra `sesiones_pomodoro` antes que `tareas`, por el `ON DELETE RESTRICT`.

#### Cambiado (SDD 1.19)
- El modelo se llama `sesion-pomodoro.model.js`, como su tabla, y no `pomodoro.model.js`.
- El ciclo cuenta el día del inicio de la sesión y no `CURDATE()`, para cumplir el caso de las 11:50 p. m. del SRS.
- Terminar no cierra vencidos antes: su fórmula ya cierra un vencido igual que RN-09.

#### Agregado (paso 2, parte 1: base de datos)
- **Migración `database/migraciones/2026-12-21-sesiones-pomodoro.sql`** y su reversión `…_revertir.sql` (avisa que borra los tiempos). Es la primera carpeta de migraciones del proyecto: cambios a bases que ya existen, cada uno con su SQL para volver atrás (estándar de despliegue §1).
- **`schema.sql`:** incluye la tabla `sesiones_pomodoro`, para las bases nuevas.
- Sin cambios de permisos: el usuario de la app ya tiene `SELECT, INSERT, UPDATE` sobre `task_manager.*`, y sigue sin `DELETE`.
- **Verificada en `task_manager_test`** (aún no en la base real): 27 de 27 casos con el usuario de la app (4 CHECK, 2 llaves foráneas RESTRICT, un solo pomodoro en curso por usuario, borrado lógico que conserva los tiempos, hora de Colombia). Hallazgo: MariaDB responde a un CHECK que falla con errno **4025**, pero `mysql2` le pone un nombre de MySQL que no corresponde (`ER_INNODB_AUTOEXTEND_SIZE_OUT_OF_RANGE`). Por eso esos errores se reconocen por `errno` y no por `code`.

#### Corregido (revisión de Eduar, antes de aplicar la migración)
- **Regla de cierre `chk_sesiones_pomodoro_cierre` (SDD 1.18):** la versión del SDD 1.17 comparaba dos condiciones con `=` y aceptaba un pomodoro cerrado al que le faltaba solo el fin o solo la duración («falso = falso» da verdadero). Ahora: en curso, sin fin y sin duración; cerrado, con los dos. Corregida en la migración, `schema.sql` y el SDD.
- **`schema.sql`:** al copiar la tabla se había colado parte del encabezado de la migración, con una línea que no era SQL válido. Se rehízo el bloque.
- La migración se fecha el **2026-12-21** (día de Colombia), no el 22.
- El encabezado de la migración avisa que `CREATE TABLE IF NOT EXISTS` no actualiza una tabla existente con otra estructura, y por qué las llaves foráneas no usan `CASCADE` ni `SET NULL`.

#### Agregado (paso 1: diseño, sin código)
- **Requisitos (SRS 1.6):** módulo POMO con RF-40 a RF-49, reglas RN-07 a RN-12 y RNF-21 a RNF-23. Se modifican RF-13 (el detalle muestra el tiempo invertido) y RF-16 (eliminar una tarea conserva sus tiempos). Decisiones de Eduar:
  - el servidor guarda el inicio y calcula la duración en segundos;
  - el temporizador se recupera al recargar o al volver a iniciar sesión, y un pomodoro vencido se cierra con 25 min, nunca más;
  - un solo pomodoro activo por usuario;
  - sin pausa;
  - el aviso se ve siempre dentro de la página;
  - el CSV va en UTF-8 con BOM y protegido contra fórmulas.
- **Diseño (SDD 1.17):**
  - tabla `sesiones_pomodoro`, con un índice único sobre una columna generada para que no haya dos pomodoros en curso, y migración con su reversión;
  - cinco endpoints nuevos;
  - temporizador que calcula con la hora del servidor, sincronización entre pestañas con `BroadcastChannel`, y sonido y notificación opcionales;
  - pruebas que «adelantan el reloj» en la base de pruebas.
- **ADR-019:** el tiempo del pomodoro lo lleva el servidor (cierre del vencido al leerlo; un solo activo por usuario). **ADR-020:** exportación como archivo descargable, CSV con BOM, `;` y protección contra inyección de fórmulas.
- **Ámbito 1.5:** módulo POMODORO, objetivo 10, fase del pomodoro y riesgo R-07 (columnas generadas en la base de Hostinger).
- **Guía de diseño 1.10:** colores de trabajo y descanso con los tokens que ya existían; componentes nuevos (barra del pomodoro, aviso al terminar, confirmar «Terminar», tiempo invertido, exportar tiempos); pantallas P-09 a P-11.
- **Mockups P-09 a P-11** en el lienzo de diseño:
  - móvil aprobado por Eduar con 8 correcciones (filtros visibles, ciclo del descanso largo RN-12, aviso al completar, vista de 360 × 640, notas de P-10, zona horaria RNF-23, cierre de vencidos antes del total y la exportación);
  - escritorio con el pomodoro en curso, aprobado el 2026-12-21; el menú ⋮ tiene el mismo orden en celular y escritorio (Más detalles, Iniciar pomodoro, Editar, Eliminar).
- Plan de aprendizaje (etapa 11 y bitácora) e iteraciones 1.15.

### Etapa 9 — Producción en Hostinger (en pausa desde 2026-12-21)

- **En pausa por decisión de Eduar:** la app sigue en local por ahora. Lo preparado (modo mantenimiento, nombres, `schema.sql`) ya está en `main`. Ver `docs/iteraciones.md` para retomarla.

#### Agregado
- **Modo mantenimiento** (P-08, estándar de despliegue §5): con `MANTENIMIENTO=true` todo responde 503 "Estamos mejorando el sistema. Vuelve en unos minutos." (la página `errores/503.html` a las personas y JSON a la API), con `Retry-After` y sin caché. Middleware `mantenimiento.js`; variable nueva en `env.js` y `.env.example`; 5 pruebas nuevas (`tests/mantenimiento.test.js`).

#### Cambiado
- Los 9 archivos en camelCase pasan a minúsculas con guiones, como pide la regla del proyecto: `registrar-error.js`, `exigir-json.js`, `limitar-intentos.js`, `manejar-errores.js`, `no-encontrado.js`, `paginas-error.js`, `paginas-privadas.js`, `verificar-csrf.js` y `log-acceso.model.js`; también `fonts/licencia-inter.txt`.
- `schema.sql` ya no crea el "Usuario de prueba": desde la etapa 7 las cuentas salen del registro.
- En producción, la consola dice "Servidor funcionando en el puerto N" (no `localhost`) y avisa si el modo mantenimiento está activo.
- SDD 1.16, iteraciones 1.13, README.
- **Verificado:** `npm test` 154/154; los 97 `import` coinciden exactamente con el nombre de su archivo.

### Etapa 8 — Pruebas automáticas (versión 0.8.0, 2026-12-19)

#### Cierre
- **Etapa 8 cerrada el 2026-12-19.** Criterio de salida cumplido: `npm test` pasa en verde (149 de 149, cinco corridas seguidas).
- Versión 0.8.0 en `package.json` (`/api/v1/salud` la informa). Iteraciones 1.11, bitácora del plan y README.

#### Agregado
- **`npm test` con 149 pruebas** (`node:test` + `supertest` ^7.3, dependencia de desarrollo) contra `task_manager_test`:
  - `auth.test.js` (31): registro, login, mismo mensaje y mismo tiempo en el fallo, cookie y JWT, tokens alterados, vencidos o falsos, cuenta desactivada, logout.
  - `seguridad.test.js` (23): token CSRF, `log_accesos`, páginas privadas (RF-35) y cabeceras de seguridad.
  - `limites.test.js` (9): 5 logins fallidos y 5 registros por hora.
  - `tareas.test.js` (38): crear, validar, ver, editar, completar, vencida, eliminación lógica y tareas ajenas.
  - `lista.test.js` (31): filtro, orden, búsqueda (mayúsculas, tildes, comodines de LIKE) y paginación.
  - `errores.test.js` (17): 404/405/400/413/415, texto dañado, 500 sin detalles, salud del servicio.
- `tests/ayudas/preparar.js`: fuerza la base de pruebas antes de cargar la app, se niega a borrar en otra base, crea usuarios sin gastar el límite de registros y entra con sesión + token CSRF como `api.js`.

#### Cambiado
- `npm test` corre los archivos uno tras otro (`--test-concurrency=1`): en paralelo se borraban datos entre sí.
- SDD 1.15 (§3, §9, §10); README (qué necesita `npm test`).
- **Verificado:** 5 corridas seguidas en verde; las pruebas fallan si se rompe la propiedad de las tareas o se quita el hash ficticio del login; `npm audit` sin vulnerabilidades.

### Etapa 7 — Autenticación y seguridad (versión 0.7.0, 2026-12-19)

#### Cierre
- **Etapa 7 cerrada el 2026-12-19.** Criterio de salida cumplido: dos usuarios no pueden ver ni modificar las tareas del otro (la tarea ajena responde 404 al leerla, cambiarla o eliminarla).
- Versión 0.7.0 en `package.json` (`/api/v1/salud` la informa).
- README: secretos de la sesión en la instalación, estructura y ejemplos con curl que inician sesión. Iteraciones 1.10 y bitácora del plan.

#### Agregado — paso 1: cuentas y sesión
- **Registro, login, logout y usuario actual** en `/api/v1/auth` (RF-01 a RF-08), con dependencias nuevas `bcrypt` ^6, `jsonwebtoken` ^9 y `cookie-parser` ^1.4:
  - Contraseñas con `bcrypt` costo 12 (`$2b$12$…`, RNF-01); de 8 a 72 caracteres y máximo 72 bytes.
  - Correo en minúsculas y único (RN-02): 409 con el error en el campo.
  - Login con el **mismo mensaje y el mismo tiempo** si el correo no existe o la contraseña está mal (RF-05): se compara contra un hash ficticio calculado al arrancar.
  - Sesión: JWT HS256 con solo el uuid, en la cookie `token` `HttpOnly; SameSite=Strict` (`Secure` en producción); cookie y token vencen juntos (`JWT_EXPIRES_IN`, 2 h).
- Middleware `autenticar`: todas las rutas de tareas exigen sesión; el usuario sale de `req.usuario.id` en lugar de `USUARIO_DEMO_ID`. Un token alterado, vencido, con `alg: none` o de una cuenta inactiva → 401, y se borra la cookie.
- `validators/auth.validator.js` y `validators/comunes.js` (lo compartido con las tareas); `models/usuario.model.js` (el hash solo sale para el login); `helpers/sesion.js`.
- `config/env.js` exige `JWT_SECRET` (mínimo 32 caracteres) y valida `JWT_EXPIRES_IN`.
- `database/pasar-tareas-de-prueba.sql`: pasa las tareas del usuario de prueba a la cuenta de Eduar y lo desactiva, en una transacción (decidido por Eduar el 2026-12-19).
- **Decidido por Eduar:** límite de 5 intentos fallidos de login cada 15 minutos (se implementa en el paso 2).
- `api.md` 1.5 y `api.http` con las peticiones de la cuenta.
- **Verificado:** 59 comprobaciones contra `task_manager_test` (validación, 409, hash, cookies, tiempos, dos usuarios que no se ven, tokens alterados, vencidos y falsos, cuenta inactiva, logout).

#### Agregado — paso 2: protecciones
- **Token CSRF** (ADR-014, RNF-20): cookie `csrf_token` legible por JavaScript y cabecera `X-CSRF-Token` en todo `POST`, `PATCH` y `DELETE` con sesión; sin token válido → 403 "Tu sesión no es válida. Recarga la página.". Firmado con `CSRF_SECRET` y atado al usuario; `GET /auth/me` lo repone si falta. Middleware `verificarCsrf`.
- **Límite de intentos** (RNF-06, `express-rate-limit` ^8.7, decidido por Eduar): login, 5 fallidos cada 15 minutos por IP + correo (los correctos no cuentan); registro, 5 cuentas creadas por hora por IP. 429 con `Retry-After` y el tiempo de espera en el mensaje.
- **`log_accesos`** (RNF-19, ADR-012): `login_exitoso`, `login_fallido` (con el correo intentado y el motivo interno), `logout`, `sesion_expirada`, `cuenta_bloqueada` (una vez por bloqueo) y `acceso_denegado` (con el motivo del CSRF), con IP y navegador; nunca la contraseña. Si el registro falla, el login sigue y el error va a `storage/logs/`.
- `trust proxy` en producción, para que el límite y el registro usen la IP real detrás del proxy de Hostinger.
- `CSRF_SECRET` obligatorio en `env.js` (mínimo 32 caracteres y distinto de `JWT_SECRET`).
- SDD 1.13, ADR-014 (implementación), `api.md` 1.6; `api.http` con la cabecera `X-CSRF-Token`.
- **Verificado:** 47 comprobaciones nuevas (3 veces seguidas) y las 59 del paso 1.

#### Agregado — paso 3: interfaz
- **`login.html` (P-01) y `registro.html` (P-02)** según los mockups M01, M02, D01 y D02: en móvil, logo arriba y formulario (en tarjeta en el login); desde 1024 px, panel de marca terracota a la izquierda y tarjeta centrada. Validación en tiempo real con los mismos límites del servidor y mensajes que dicen cómo corregir ("Te faltan 5 caracteres: usa mínimo 8."), contador del nombre, `autocomplete` correcto y foco en el primer campo con error. Un error nunca borra lo escrito.
- **Registro que entra solo:** al crear la cuenta se inicia sesión y la lista saluda con "Cuenta creada. Bienvenido, …"; el login saluda con "Hola, …".
- **Cabecera de la lista con el nombre y "Cerrar sesión"** (`componentes/sesion.js`); en móvil solo el botón, para que quepa a 320 px. Al salir se borran los borradores del navegador.
- **`api.js`:** envía `X-CSRF-Token` en todo cambio; un 401 lleva a la página 401; un 403 pide un token nuevo y reintenta una vez antes de ir a la página 403.
- **Páginas 401 y 403** (P-08), sin JavaScript.
- **Middleware `paginasPrivadas.js`** (RF-35): `/` sin sesión → 303 a `login.html`; con la sesión vencida → página 401; `login.html` y `registro.html` con sesión → 303 a `/`. `cookie-parser` va antes de `express.static`.
- `componentes/auth.js`, `cuenta.js` (entrada de las páginas de cuenta) y `utilidades/combinar.js` (lo comparten `tareas.js` y `auth.js`).

#### Cambiado — paso 3
- Login fallido: "Correo o contraseña incorrectos. Revisa los datos e intenta de nuevo." (texto del mockup P-01).
- El borrador del formulario de tareas se guarda por usuario (`tareas:borrador:crear:<id>`, estándar §3.4): en un computador compartido nadie ve el de otro.
- Service Worker `v2`, para renovar la copia de `estilos.css`.
- SDD 1.14 (§3 y §8: un 401 lleva a la página 401 en vez de directo al login), `api.md` 1.7.
- **Verificado:** 69 comprobaciones en el navegador (login, registro, entrar solo, CSRF perdido y repuesto, cerrar sesión, sesión vencida, sin scroll horizontal de 320 a 1280 px, orden de Tab); flujo 38/38 y teclado 24/24 adaptados para entrar con una cuenta; auth 59/59 y protecciones 47/47.

#### Cambiado — refinamiento: saludo según la hora (pedido por Eduar)
- Al iniciar sesión, la lista saluda con el nombre de la sesión y la hora de Colombia, sin mostrar la hora: "Hola, Eduar, buenos días." (5:00–11:59), "buenas tardes" (12:00–18:59) o "buenas noches" (19:00–4:59). Aviso de éxito de 4 s, una sola vez: al recargar no se repite.
- `utilidades/saludo.js` (nuevo) y `horaColombia()` en `utilidades/fechas.js`. El nombre sale de `GET /auth/me` (`sesion.js`); el mensaje del API "Hola, …" no cambia.
- **Verificado:** las 24 horas y los bordes de cada franja; en el navegador el saludo aparece ~0,5 s después de abrir la lista y se va a los 4 s; cuentas 69/69, flujo 38/38.

### Etapa 6 — Base de datos (versión 0.6.0, 2026-12-19)

#### Cierre
- **Etapa 6 cerrada el 2026-12-19.** Criterio de salida cumplido: las tareas persisten tras reiniciar el servidor y todas las comprobaciones anteriores siguen en verde.
- Versión 0.6.0 en `package.json` (`/api/v1/salud` la informa).
- Iteraciones 1.9 y bitácora del plan.

#### Agregado
- **Las tareas se guardan en MySQL/MariaDB** (`mysql2` ^3.27, dependencia nueva). `tarea.model.js` se reescribió con consultas preparadas (`pool.execute` con `?`); el controlador no cambió:
  - Columnas explícitas (sin `SELECT *`) y siempre `usuario_id = ? AND estado = 'activo'`.
  - Lista: `COUNT(*)` y la página pedida con `LIMIT/OFFSET` desde la base; búsqueda con `LIKE` escapando `%`, `_` y `\`; mayúsculas y tildes las ignora la intercalación `utf8mb4_unicode_ci`.
  - Orden desde una lista blanca (`?` no sirve para columnas ni para `ASC/DESC`); prioridad con `FIELD()`; sin fecha fin siempre al final; empates con RF-18.
  - Completar guarda `completada_en = NOW()` solo si estaba pendiente; reabrir la borra.
- `database/schema.sql`: tablas `usuarios`, `tareas` y `log_accesos` (SDD §4.3) y un usuario de prueba (id 1) hasta que exista el registro (etapa 7).
- `database/usuario-app.sql`: bases `task_manager` y `task_manager_test` y el usuario `task_manager` con permisos mínimos (sin `DELETE` en producción, sin `DROP`). Las copias con contraseña real (`*.local.sql`) las ignora Git.
- `config/db.js`: pool de 10 conexiones, fechas `DATE` como texto, hora de Colombia en cada conexión (`SET time_zone = '-05:00'`).
- `config/env.js`: carga `.env` con `process.loadEnvFile()` (**ADR-018**, en lugar de `dotenv`) y valida `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` y `DB_NAME`; rechaza `DB_USER=root`.
- `manejarErrores`: `ER_DUP_ENTRY` → 409; base caída o mal configurada → 503 sin detalles técnicos (el detalle va al log).
- `GET /api/v1/salud` verifica la base (`SELECT 1`) y responde 503 si no responde.
- Al arrancar, la consola dice `Base de datos conectada` o qué corregir (servicio apagado, contraseña, base o tablas que faltan).
- README con la instalación de la base y la nota del puerto cuando hay dos servidores; `.env.example` con las variables de la base; SDD 1.12; iteraciones 1.8.

#### Verificado (2026-12-19)
- Contra `task_manager_test`: foto de la API (48 peticiones) idéntica a la versión en memoria; buscar 20/20; textos dañados 7/7; errores 24/24; flujo en el navegador 38/38; teclado 24/24; 37 comprobaciones nuevas de la base; las tareas siguen idénticas después de reiniciar el servidor.

### Etapa 5B — Frontend (versión 0.5.0, 2026-12-19)

#### Cierre
- **Etapa 5B cerrada el 2026-12-19.** Criterio de salida cumplido: crear, editar, completar y eliminar tareas desde la interfaz, igual a los mockups. Verificado por Eduar en escritorio y como iPhone 16; Lighthouse en incógnito 100 / 100 / 100 / 100.
- Versión 0.5.0 en `package.json` (`/api/v1/salud` la informa).
- Trasladado: login, registro, `auth.js` y páginas 401/403 a la etapa 7; página 503 a la etapa 9.
- Iteraciones 1.7 y bitácora del plan.

#### Accesibilidad y rendimiento (2026-12-19)
- **Checklist de accesibilidad (guía §8) verificado** en la interfaz real a 393 y 1280 px: contraste de cada texto, nombres de botones, etiquetas de campos y `aria-describedby` sin faltantes.
- **Corregido:**
  - Áreas táctiles de 44 px en el logo "Tareas", los filtros y los encabezados ordenables (medían 30–40 px).
  - Al cerrar un modal abierto desde el menú ⋮ (detalle, editar, eliminar), el foco se perdía en `<body>` y quien usa teclado volvía al inicio de la página. Ahora vuelve al botón ⋮ de esa tarea, o a "Nueva tarea" si se eliminó.
  - Un borrador recuperado con un dato inválido (ej. fecha fin anterior) dejaba "Crear tarea" deshabilitado sin mostrar el error. Ahora lo recuperado cuenta como tocado y el error se ve.
- **Rendimiento:**
  - Compresión gzip/brotli con `compression` (dependencia nueva): la página pasa de 251 KiB a 136 KiB.
  - La lista dibuja solo la vista que se ve (tarjetas hasta 1023 px, tabla desde 1024 px) con `x-if`; antes Alpine dibujaba las dos.
  - `hoyColombia()` ya no crea un `Intl.DateTimeFormat` en cada llamada (era lo más lento según el *profiler*): Colombia está siempre en UTC−5. Mismo resultado que `Intl` en todo 2026.
  - `<link rel="modulepreload">` para descargar los módulos en paralelo.
  - Parche de una línea en Alpine CSP para que no lea los objetos de la API obsoleta *Fenced Frame* (ADR-015, decidido por Eduar).
- `meta description` en la app y en las páginas de error.
- **Lighthouse (Chrome):** accesibilidad, buenas prácticas y SEO **100** en móvil y escritorio; rendimiento **100** en escritorio y **87–90** en móvil (mediana de 7 mediciones; antes 73). Eduar lo midió en Chrome, en incógnito (sin extensiones) y como iPhone 16: **100 / 100 / 100 / 100**.
- **Verificado:** 24 comprobaciones solo con teclado; auditoría de accesibilidad sin hallazgos; flujo completo 38/38; errores 24/24; foto de la API sin cambios (solo la fecha "hoy" de las pruebas); buscar 20/20; textos dañados 7/7.
- Guía de diseño 1.9, SDD 1.11, iteraciones 1.6.

#### Agregado
- **Buscar y ordenar la lista** (RF-25, RF-26) en `GET /api/v1/tareas`, en memoria:
  - `buscar`: texto en el título o la descripción, sin distinguir mayúsculas ni tildes (`normalize("NFD")`); vacío = sin búsqueda; más de 100 caracteres o repetido → 400.
  - `orden` (`titulo`, `prioridad`, `fecha_fin_estimada`) y `dir` (`asc`, `desc`): solo valores de una **lista blanca** del validador; prioridad por importancia; sin fecha fin siempre al final; empates con el orden de RF-18. `dir` sin `orden` → 400.
- `docs/api.http`: ejemplos de búsqueda y orden.
- **Interfaz, primer paso: ver la lista** (`public/`, servido con `express.static`):
  - `index.html` con P-03 y P-04: tarjetas en móvil y tableta, tabla desde 1024 px; buscador (300 ms, ✕), filtros, orden por encabezado (↑ ↓ y `aria-sort`) o "Ordenar por" en móvil, paginación 10/20/50; estados cargando (skeleton), vacío, sin resultados del filtro, sin resultados de la búsqueda y error con "Reintentar". Búsqueda, filtro, orden y página quedan en la URL (RF-36).
  - `css/tokens.css` (guía §6) y `css/estilos.css` mobile-first; Inter local (`fonts/`, licencia OFL); logo y favicon.
  - `js/api.js` (único archivo con `fetch`), `js/componentes/tareas.js` y `js/main.js`; Alpine CSP 3.17.6 local en `vendor/`.
- **ADR-015:** Alpine versión CSP con una CSP estricta.
- **Interfaz, segundo paso: crear, editar, completar y eliminar** (RF-30, RF-32, RF-34), sin salir de la lista:
  - Formulario P-05 en un **modal** (`<dialog>` nativo; hoja inferior en móvil) para crear y editar: help text, contadores 0/150 y 0/1000, validación al escribir con los mismos mensajes del servidor, fecha fin con `min` = fecha de inicio, foco en el primer campo con error, botón deshabilitado con errores y "Guardando…" con spinner. Los errores 400 del servidor se muestran en su campo sin borrar lo escrito.
  - **Borrador automático** del formulario de crear en `localStorage` (500 ms, caduca a los 7 días): al volver aparece "Recuperamos lo que estabas llenando" con "Descartar borrador"; se borra al crear la tarea.
  - Casilla para **completar** o reabrir desde la tarjeta o la fila; el clic en la casilla no abre el detalle.
  - Menú **⋮ Opciones** con "Más detalles", "Editar" y "Eliminar"; se cierra con clic afuera o Esc. Toda la fila o tarjeta abre el **detalle** (P-06) en un modal.
  - **Eliminar** pide confirmación nombrando la tarea ("¿Seguro que quieres eliminar «X»?", foco en "Cancelar").
  - **Avisos (toasts, P-07)** de éxito y de error con icono, que se cierran solos a los 4 s o con ✕.
  - Botón "Nueva tarea" en el encabezado (escritorio) y en una barra fija inferior (móvil); el estado vacío ofrece "Crear la primera tarea".
  - Archivos nuevos: `js/componentes/avisos.js` (antes planeado como `toast.js`), `js/componentes/formulario-tarea.js` y `js/utilidades/fechas.js` (fecha de hoy en Colombia y formatos es-CO). `js/api.js` suma `crearTarea`, `editarTarea`, `cambiarCompletada` y `eliminarTarea`.

- **Páginas de error (P-08), igual al mockup:**
  - Una dirección que no existe (ej. `/tareass`) muestra la página **404** "No encontramos esta página" con "Ir a mis tareas", y responde con el código 404 (antes salía el texto por defecto de Express).
  - Un error del servidor en una ruta web muestra la página **500** "Algo falló de nuestro lado" con "Intentar de nuevo"; el detalle sigue yendo solo a `storage/logs/`.
  - La API no cambia: sus errores siguen en JSON.
  - Aviso **"Sin conexión"** dentro de la app: aparece cuando se cae el internet y, al volver, se oculta y la lista se recarga sola.
  - Archivos: `public/errores/404.html` y `500.html` (sin JavaScript, para que se vean aunque algo más falle), `src/middlewares/paginasError.js` y `public/js/componentes/conexion.js`.
  - **Página "Sin conexión" propia** al abrir o recargar Tareas sin internet (antes salía el dinosaurio de Chrome): un **Service Worker** (`public/sw.js`, ADR-017) guarda `errores/sin-conexion.html` con su CSS, fuente y logo, y la muestra solo cuando la red falla ("red primero"). Pedido por Eduar al probar.
  - **Ruta de la API inexistente abierta en el navegador** (ej. `/api/v1/nada`): muestra la página 404 de Tareas; `fetch`, curl y otros programas siguen recibiendo JSON (cabecera `Accept`, ADR-016, excepción al estándar de APIs decidida por Eduar).
  - Las páginas 401 y 403 se hacen en la etapa 7 (inicio de sesión) y la 503 de mantenimiento con el despliegue.

#### Seguridad
- **`helmet`** en todas las respuestas, con CSP estricta: scripts, estilos, fuentes y `fetch` solo desde nuestro servidor; sin `'unsafe-eval'` ni estilos en línea (ADR-015).
- **Textos dañados rechazados:** si el título, la descripción o `buscar` llegan con `�` (bytes que no eran UTF-8 y `express.json` reemplazó en silencio), la API responde 400 en vez de guardar el texto roto. Se descubrió cuando Eduar probó con curl en Git Bash: Windows convertía la "ó" del argumento y se guardaba "t�ner".

#### Verificado
- Foto antes/después: 48 de 48 respuestas antiguas idénticas (nada se rompió).
- 20 comprobaciones de los criterios de aceptación de RF-25 y RF-26, todas correctas.
- 7 comprobaciones de textos dañados (POST, PATCH y `buscar`), todas correctas.
- Eduar verificó en Git Bash: `buscar=TONER` encuentra "Comprar tóner" y `orden=estado` responde 400.
- Interfaz probada en Edge (sin ventana) a 360, 390, 1100 y 1280 px: sin scroll horizontal, sin errores ni bloqueos de la CSP en la consola; búsqueda desde la URL, sin resultados, filtro Completadas, orden por prioridad y página 2 de 3. Foto de la API: 47/48 iguales (solo cambia `/`, que ahora es la página).
- Segundo paso probado de punta a punta en Edge (sin ventana) con 38 comprobaciones, todas correctas: validación y foco, errores del servidor sin perder lo escrito, crear, completar, menú ⋮, editar, detalle, eliminar con confirmación, borrador recuperado tras recargar y móvil sin scroll horizontal. API: foto 47/48 (igual que antes), buscar 20/20 y textos dañados 7/7.

#### Verificado (páginas de error)
- 24 comprobaciones del servidor: una dirección web inexistente da la página 404 (GET y POST, cualquier profundidad); `/api/v1/nada` y `/api/tareas` dan la página 404 al navegador y JSON a `api.js` y a curl; una tarea inexistente y el 405 siguen en JSON; el error 500 da la página sin detalle técnico en la web y JSON en la API. Foto de la API sin cambios de comportamiento (solo cambia la fecha "hoy" de las tareas de prueba); buscar 20/20 y textos dañados 7/7.
- Edge a 393 y 1280 px sin scroll horizontal. El aviso sin conexión aparece y desaparece al simular la caída de red. Service Worker probado con el servidor apagado: al recargar sale "Sin conexión · Tareas" con su fuente y colores, y al volver el servidor regresa la app con sus tareas. Flujo completo: 38 de 38.

#### Corregido
- **Scroll horizontal en el celular con letra grande:** Eduar lo vio en Chrome (iPhone 16, 393 px). Si el navegador o el teléfono agranda el texto, los filtros "Todas / Pendientes / Completadas" no cabían en una línea y empujaban la página hacia el lado (el ⋮ quedaba fuera de la pantalla). Ahora los filtros y "Ordenar por" bajan de línea cuando no caben, sin partir palabras, y el selector nunca pasa del ancho de la pantalla. Probado con texto al 100 %, 125 %, 150 % y 200 % a 320, 360 y 393 px: sin scroll horizontal.

#### Cambiado
- `GET /` ya no responde "¡Hola!": entrega `public/index.html`.
- Guía de diseño 1.8 (tokens nuevos; regla de tokens precisada por Eduar: colores siempre con tokens, medidas de un solo componente escritas directamente) y SDD 1.8.
- SDD 1.9 (archivos del frontend en §2.4 y §3) e iteraciones 1.4.
- SDD 1.10 (páginas de error en §3 y §8, ADR-016 y ADR-017), `api.md` 1.4 e iteraciones 1.5.

### Etapa 5A — Diseño UI (cerrada el 2026-12-15)

#### Decisiones (de Eduar)
- **PA-03:** tarjetas en móvil y tableta, **tabla desde 1024 px**, como pide el estándar (sin excepción).
- **PA-10:** "Media" y "Vencida" comparten el ámbar, pero se distinguen por **forma**: "Media" es una etiqueta con fondo; "Vencida" es texto con icono de reloj, sin fondo.
- **G-01:** el nombre visible es "Tareas".
- **Mockups de escritorio y ajustes de ADR-013:** aprobados.
- **G-03:** fuente Inter alojada localmente (funciona sin internet).
- **PA-14:** la lista cumple el estándar §2.1 con **buscador** y **orden por columna**.
- **Etapa 5A cerrada:** guía y mockups de móvil y escritorio aprobados por Eduar.

#### Agregado
- Mockups de **escritorio** (1280 px) en el lienzo de diseño: P-01 inicio de sesión y P-02 registro (panel de marca a la izquierda), y P-03 lista como **tabla** de 5 columnas con menú ⋮ abierto, paginación y estado cargando.
- Componente **Tabla de tareas** en la guía (§5), con encabezados ordenables, y componentes **Buscador** y **Ordenar por** (móvil).
- **Requisitos nuevos (SRS 1.5):** RF-25 buscar por título o descripción, sin distinguir mayúsculas ni tildes; RF-26 ordenar por título, prioridad o fecha fin; RF-36 buscador y orden en la pantalla, con el estado en la URL.
- **Diseño de la API (`api.md` 1.3, SDD 1.7):** parámetros `buscar`, `orden` y `dir` en `GET /api/v1/tareas`. En SQL, `buscar` va siempre como parámetro y `orden` pasa por una lista blanca (no se puede usar `?` en `ORDER BY`). Se implementan en la 5B.
- Mockups: P-03 con buscador y orden (escritorio y móvil) y P-04 "Sin resultados de la búsqueda" (escritorio).

#### Cambiado
- Mockups móviles ajustados a ADR-013: P-03 con "inicio → fin" y "Cerrada el …", P-05 con fecha de inicio y fecha fin aproximada (cada una con su help text) y P-06 con inicio, fin aproximado y cierre real.
- Textos del estándar: "Crear tarea" (antes "Guardar"), "Sí, eliminar" y "Ya no podrás verla ni usarla" (antes "Esta acción no se puede deshacer").
- **Guía de diseño 1.7**, **SRS 1.5**, **SDD 1.7**, **`api.md` 1.3**, **iteraciones 1.3**.

### Etapa 4 — Arquitectura MVC (versión 0.4.0, 2026-12-15)

#### Cambiado
- `src/routes/tareas.routes.js` se dividió en tres capas, **sin cambiar el comportamiento de la API**:
  - `src/models/tarea.model.js`: el arreglo en memoria y las funciones `listar`, `buscar`, `crear`, `actualizar` e `inactivar` (las únicas que tocan los datos). Son `async` y devuelven copias, para que en la etapa 6 solo se reescriba el modelo.
  - `src/controllers/tareas.controller.js`: lee la petición, llama al modelo con `await` y responde; decide qué campos ve el cliente (`aRespuesta`, `vencida`).
  - `src/routes/tareas.routes.js`: solo método + URL + middlewares + controlador.
- `server.js` y `registrarError.js` leen la configuración de `config/env.js` en vez de `process.env`.
- `package.json`: versión 0.4.0. **SDD 1.6** (§2.2, §3), README y CLAUDE.md.

#### Agregado
- `src/config/env.js`: lee y valida `PORT` (entero de 1 a 65535; vacío → 3000) y `NODE_ENV` (`development`, `production` o `test`). Si algo está mal, el servidor no arranca y dice qué corregir, sin stack.

#### Verificado
- Regresión por comparación: 48 peticiones (CRUD, paginación, filtros, validación, 400/404/405/413/415, eliminación lógica, propiedad) respondieron **idéntico** antes y después del cambio (estado, cabeceras `Allow` y `X-Powered-By`, y cuerpo).
- `PORT=abc` y `NODE_ENV=prod` detienen el arranque con mensaje claro (código de salida 1); el servidor real arranca y `/salud` responde.
- Etapa 4 verificada por Eduar en Git Bash: `npm run dev`, `/salud`, CRUD y `PORT=abc`.

### Repaso de la etapa 2 (2026-12-10)

#### Corregido
- `npm run dev` reiniciaba el servidor con el primer POST y borraba las tareas en memoria: `node --watch` vigila todos los módulos cargados, incluido `node_modules`, y en Windows detectaba como cambio la carga de `iconv-lite/encodings/dbcs-data.js`. Ahora usa `node --watch-path=src`, que solo vigila el código del proyecto. Reportado por Eduar. SDD 1.5, README y CLAUDE.md actualizados.

#### Verificado
- Etapa 2 verificada por Eduar: 13 pruebas en Git Bash correctas.

### Etapa 3 — Validaciones y errores (versión 0.3.0, 2026-12-09)

#### Decisiones (de Eduar)
- **PA-11 → ADR-013:** toda tarea tiene **fecha de inicio** obligatoria (por defecto hoy); la "fecha límite" pasa a ser **fecha fin estimada** (opcional, aproximada, ≥ inicio); el **cierre real** es cuando se completa (`completada_en`, lo pone el servidor).
- **PA-13 → ADR-014:** **token CSRF** firmado en la cabecera `X-CSRF-Token`, además de `SameSite=Strict`, porque `SameSite` no protege entre subdominios del mismo dominio. Se implementa en la etapa 7.
- **PA-12:** contraseña de 8 a 72 caracteres, por el estándar de backend §4 (bcrypt solo usa 72 bytes).

#### Agregado
- `src/validators/tarea.validator.js` (RF-20 a RF-24): título de 1 a 150, descripción hasta 1000 (en blanco → `null`), prioridad permitida, fechas reales `AAAA-MM-DD` (rechaza `2026-02-30`), fin ≥ inicio, `completada` booleano y cuerpo que debe ser un objeto. Cada error explica cómo corregirlo.
- Middlewares: `validar.js` (400 con `errores` por campo), `exigirJson.js` (415), `noEncontrado.js` (404 y 405 con la cabecera `Allow`) y `manejarErrores.js` (400 por JSON mal formado, 413, 415 y 500 genérico).
- `src/helpers/registrarError.js`: el detalle técnico de un 500 va a `storage/logs/errores-AAAA-MM-DD.log` (sin el cuerpo de la petición); `storage/logs/` en `.gitignore`.
- `fechas.js`: `hoyColombia()` y `esFechaValida()`.
- Tareas: `fecha_inicio`, `fecha_fin_estimada`, `completada_en` y `vencida` (calculado por el servidor, RN-05).
- `docs/iteraciones.md`: lo hecho y lo pendiente por etapa, con fechas de inicio, fin estimada y cierre.
- ADR-013 y ADR-014. Nuevos RN-06 y RNF-20.

#### Cambiado
- `fecha_limite` → `fecha_fin_estimada` en la API, el modelo y la documentación.
- Orden de la lista (RF-18): pendientes; por fin estimada (sin fin al final); por inicio.
- `app.js`: orden explícito de los middlewares, manejador de errores al final, `/api` sin versión → 404, `x-powered-by` desactivado.
- Rutas con `router.route()` y `.all(metodoNoPermitido)`.
- `package.json`: versión 0.3.0.
- **SRS 1.4** (RF-03, RF-10, RF-14, RF-15, RF-18, RF-23, RN-05, RN-06, RNF-20), **SDD 1.4** (tabla `tareas`, CHECK de fechas, índice, §5, §6 CSRF, §7 `CSRF_SECRET`, §8), **api.md 1.2**, **guía 1.6** (campos de fecha de P-05, tarjeta, P-08 con 403; PA-09 resuelta), **Ámbito 1.4**, ADR-012 (evento `acceso_denegado`), `api.http`, plan, README y CLAUDE.md.

#### Corregido
- El JSON mal formado ya no devuelve la página HTML de Express con el stack técnico: responde 400 en JSON (RNF-07).
- Las rutas inexistentes y los métodos no permitidos responden en JSON (404/405), no en HTML.
- La prioridad, los límites de texto y las fechas ahora se validan (antes se aceptaba `"prioridad": "urgente"`).

#### Verificado
- 59 comprobaciones automáticas con curl (regresión de la etapa 2 + validación + errores), todas en verde.
- Prueba del error 500 con el manejador real: el usuario recibe un mensaje genérico; el log guarda el método, la ruta, el mensaje y el stack.

#### Pendiente
- Ajustar los mockups P-03, P-05 y P-06 por las fechas nuevas (guía §7.1).

### Diseño — mockups móviles aprobados (2026-12-09)

#### Cambiado
- **Guía de diseño 1.5:** mockups móviles de P-01 a P-08 aprobados (§7.1). Están en el lienzo de diseño de Claude "Wireframes task-manager-web", sección "Mockups móvil · terracota". Falta la versión de escritorio de P-01 a P-03.
- **Plan de aprendizaje:** estado de la etapa 5A y bitácora.

### Etapa 2 — API de tareas en memoria (versión 0.2.0, 2026-12-09)

#### Decisiones (de Eduar)
- **PA-01 → ADR-010:** eliminación **lógica** de tareas (columna `estado` activo/inactivo), sin restaurar en la versión 1. Cambia RF-16 y RN-04.
- **PA-02 → ADR-011:** la API sigue el **estándar de APIs REST de Shonna Tech**: `/api/v1`, `{ ok, mensaje, datos, meta, errores }`, `uuid` en las URL, `PATCH` para editar, listas paginadas.
- **PA-04 → ADR-012:** se implementa `log_accesos` (etapa 7); la tabla `auditoria` queda como **excepción** al estándar.

#### Agregado
- **API de tareas en memoria** (`src/routes/tareas.routes.js`), montada en `/api/v1/tareas` (RF-10 a RF-19):
  - `GET /tareas`: lista paginada (`pagina`, `por_pagina`: 20 por defecto, máximo 100), filtro `completada=true|false` y orden de RF-18. Un parámetro desconocido o inválido responde 400 con `errores`.
  - `GET /tareas/{uuid}`, `POST /tareas` (201), `PATCH /tareas/{uuid}` (editar, completar o reabrir) y `DELETE /tareas/{uuid}` (lógico, 200).
  - Regla de propiedad desde ya: se filtra por usuario (fijo hasta la etapa 7: `USUARIO_DEMO_ID`) y por `estado = 'activo'`. Una tarea inexistente, ajena o eliminada da 404 con el mismo mensaje.
  - Lista blanca de campos: se ignoran `estado`, `usuario_id` e `id` enviados por el cliente, y la salida nunca incluye el id interno, `usuario_id` ni `estado`.
- `GET /api/v1/salud` → `{ ok: true, datos: { estado: "en_linea", version } }`.
- `src/routes/index.js`: agrupa la API bajo `/api/v1`.
- `src/helpers/respuestas.js`: `responderExito` / `responderError`, el formato único de respuesta.
- `src/helpers/fechas.js`: fechas ISO 8601 en hora de Colombia (`-05:00`).
- `express.json({ limit: "1mb" })`: límite del cuerpo de la petición (estándar de APIs §7).
- `docs/api.http`: colección de pruebas para la extensión REST Client de VS Code (estándar de APIs §11).
- ADR-010, ADR-011 y ADR-012.
- Requisitos nuevos: **RF-19** (paginación) y **RNF-19** (registro de accesos). Nueva pregunta **PA-13** (token CSRF, etapa 7).

#### Cambiado
- `package.json`: versión 0.2.0 (funcionalidad nueva compatible, SemVer).
- **SRS 1.3:** RF-16 (eliminación lógica), criterios de RF-07, RF-12 y RF-15 con las rutas nuevas, RN-02 (correo en minúsculas), RN-04 decidida, tabla de la API en `/api/v1`.
- **SDD 1.3:** modelo de datos según el estándar de BD (`uuid`, `estado` con CHECK, `actualizado_en` nulo, `ON DELETE RESTRICT`, tabla `log_accesos`, `SET time_zone`), decisiones de datos completas, §5 con el formato nuevo, seguridad (cuerpo de 1 MB, uuid, CSRF pendiente), trazabilidad y estructura actualizadas.
- **api.md 1.1:** reescrito con el formato del estándar y el estado de implementación de cada endpoint.
- **Ámbito 1.3:** API en `/api/v1`; eliminación lógica y registro de accesos en el alcance; papelera y auditoría fuera de alcance.

#### Verificado
- 25 pruebas manuales con curl contra el servidor real: creación, filtro, orden, paginación (y el tope de 100), edición parcial, completar, eliminación lógica, 404 de una tarea eliminada o inexistente, campos internos que no se pueden colar ni salen en la respuesta, y errores 400 con `errores` por campo.

#### Conocido (se corrige en la etapa 3)
- Un JSON mal formado responde con la página HTML de error de Express, que en desarrollo muestra el stack técnico (incumple RNF-07).
- Las rutas de la API que no existen, y los métodos no permitidos (`PUT`), responden con HTML en lugar de JSON (404/405).
- Todavía no se validan los límites de `titulo` y `descripcion`, los valores de `prioridad` ni el formato de `fecha_limite` (RF-20 a RF-24).

### Etapas 0 y 1, y documentación inicial (versión 0.1.0, 2026-12-09)

#### Corregido
- **Falso aviso "Servidor funcionando" con el puerto ocupado** (causa del problema anotado en la bitácora el 2026-12-01). En Express 5, `app.listen` ejecuta su función de aviso también cuando falla y le pasa el error como primer argumento. El código no lo revisaba: imprimía el mensaje de éxito y el proceso terminaba en silencio. Ahora `src/server.js` revisa el error, explica qué pasó (`EADDRINUSE` = puerto ocupado) y termina con código 1. Etapa 0 del plan; SDD §8.
- **Script de pruebas del SDD que fallaba en Node 24.** `node --test tests/` ya no acepta carpetas (comprobado). Se cambió a `node --test`, que busca solo los archivos `*.test.js`. SDD §9 y §10.

#### Agregado
- Repositorio público en GitHub: github.com/Eduar1981/task-manager-web, con la rama `main` conectada a `origin`. Cierra la etapa 1. RNF-14.
- Repositorio Git en la rama `main`, con `core.ignorecase false` (estándar de arquitectura §3). Etapa 1.
- `.gitignore`: excluye `node_modules/` y `.env` (el repo será público). RNF-03.
- `.gitattributes`: finales de línea LF, porque producción es Linux.
- `.env.example`: plantilla sin secretos. Hoy tiene `NODE_ENV` y `PORT`; las variables de BD y JWT están comentadas hasta las etapas 6 y 7. RNF-12.
- Scripts de npm: `dev` (`node --watch`), `start` y `test`. SDD §10.
- `src/server.js`: punto de entrada que arranca el servidor; el puerto sale de `PORT` (por defecto 3000). RNF-12.
- `README.md`, `CLAUDE.md` y este `CHANGELOG.md` (estándar de arquitectura §5).

#### Documentación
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

#### Diseño (aprobado por Eduar el 2026-12-09, guía 1.3)
- Base de neutros cálidos y acento terracota `#B23A1E` en lugar del índigo `#4F46E5` (G-02).
- Color de error carmesí `#BE123C` (antes `#B91C1C`) e icono de papelera en el botón Eliminar, para distinguirlo del terracota (G-07).
- Logo "T con check" (G-08); "por Shonna Tech" en login, registro y pie de página (G-04).
- Wireframes móviles P-01 a P-08 aprobados; modal como hoja inferior en móvil (G-05).

#### Pendiente de decisión (resueltas el 2026-12-09 en la etapa 2: ADR-010, ADR-011, ADR-012)
Las preguntas abiertas que bloquean el diseño de la API y de la BD (antes de la etapa 2):
- **PA-01** Eliminación lógica o física de tareas (`02-srs.md` §9).
- **PA-02** Formato de la API: `/api/v1` y `{ ok, mensaje, datos }` o el formato actual (`03-sdd.md` §15).
- **PA-04** Tablas de auditoría y registro de accesos (`02-srs.md` §9).

El resto (PA-03, PA-05 a PA-12, G-01, G-03) puede esperar a su etapa.

#### Cambiado
- `src/app.js` ahora solo configura Express y exporta la app, sin `listen`. Así las pruebas podrán usarla sin abrir un puerto. SDD §3.
- Paso de CommonJS (`require`) a ES Modules (`import`/`export`, `"type": "module"`). Decisión ADR-001 (antes D-01).
- `package.json`: `main` apunta a `src/server.js`, versión `0.1.0`, descripción, autor, `engines.node >= 24` y `private: true` (evita publicarlo por error en npm).
