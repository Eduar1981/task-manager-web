# API — task-manager-web

| Versión | Fecha | Estado | Autor |
|---|---|---|---|
| 1.17 | 2026-12-29 | En revisión | Eduar Corrales — Shonna Tech |

## Control de versiones

| Versión | Fecha | Cambios | Requisitos afectados |
|---|---|---|---|
| 1.0 | 2026-12-09 | Versión inicial, tomada de `03-sdd.md` §5 y `02-srs.md` §3. Ningún endpoint implementado | RF-01 a RF-24 |
| 1.1 | 2026-12-09 | Formato del estándar de APIs Shonna (ADR-011): `/api/v1`, `{ ok, mensaje, datos, meta, errores }`, `uuid`, `PATCH` para editar y completar, paginación, `DELETE` lógico con 200 (ADR-010). Endpoints de tareas y salud implementados en memoria (etapa 2) | RF-10 a RF-19 |
| 1.2 | 2026-12-09 | **Etapa 3:** validación completa (límites, prioridad, fechas reales), 404/405/415 en JSON, errores sin detalles técnicos. **Fechas** (ADR-013): `fecha_inicio` obligatoria, `fecha_fin_estimada` (reemplaza a `fecha_limite`), `completada_en` y `vencida`. **CSRF** (ADR-014): cabecera `X-CSRF-Token` desde la etapa 7. Contraseña de 8 a 72 caracteres (PA-12) | RF-03, RF-10, RF-14, RF-15, RF-18, RF-20 a RF-24, RNF-07, RNF-20 |
| 1.3 | 2026-12-15 | Parámetros `buscar`, `orden` y `dir` en `GET /api/v1/tareas` (PA-14, SRS 1.5), implementados en memoria al iniciar la iteración 5B. Textos dañados (`�`) → 400 | RF-25, RF-26, RF-24 |
| 1.4 | 2026-12-17 | Ruta inexistente abierta desde el navegador: página 404 en vez de JSON (ADR-016); los programas siguen recibiendo JSON | RNF-20 |
| 1.5 | 2026-12-19 | **Etapa 7, paso 1:** registro, login, logout y `/me` implementados; las rutas de tareas exigen sesión (401). Nombre de 2 a 100 caracteres, solo letras y espacios (estándar UI/UX §3.3; antes decía 1). Registro no inicia sesión. Datos en MySQL desde la etapa 6 | RF-01 a RF-08 |
| 1.11 | 2026-12-28 | **Iteración 9, preparación (ADR-023):** registro cerrado con `REGISTRO_ABIERTO=false` (403 en `POST /auth/registro`, antes del límite y del validador) y nueva ruta pública `GET /api/v1/configuracion` | RF-53 |
| 1.12 | 2026-12-28 | **Iteración 9, preparación (SDD 1.26 §4.6):** cuando dos operaciones cambian los mismos datos al mismo tiempo y la base deshace una (errores 1020 y 1213 de MariaDB), cualquier ruta responde **409** «Otra operación cambió estos datos al mismo tiempo. Intenta de nuevo.», en vez de 500. No se guardó nada a medias |
| 1.13 | 2026-12-28 | **Iteración 9, demo, paso 2 (RF-54, RN-14):** `GET /auth/me` agrega `es_demo` y `vence_en`. El registro rechaza `@demo.invalid` (400). Una demo vencida recibe 401 «La demo terminó…» en cualquier ruta con sesión. El login nunca entra a una demo |
| 1.14 | 2026-12-28 | **Iteración 9, demo, paso 3 (RF-55 a RF-57):** nuevo `POST /auth/demo`; `GET /configuracion` agrega `demo_activa`; `POST /tareas` responde 409 cuando una demo ya tiene 30 tareas | RF-55 a RF-57 |
| 1.15 | 2026-12-29 | **Iteración 9, demo, paso 4 (RF-58, ADR-022):** sin rutas nuevas. Las demos vencidas hace más de 5 minutos se borran (al arrancar y cada 15 minutos); desde entonces su cookie recibe 401 «Tu sesión no es válida. Inicia sesión de nuevo.» en vez de «La demo terminó…» | RF-58 |
| 1.16 | 2026-12-29 | **Iteración 9, demo, paso 5 (RF-59):** `GET /configuracion` agrega `demo_duracion_segundos` (la duración de cada demo, o `null` con la demo apagada) para la ayuda de «Probar la demo» | RF-59 |
| 1.17 | 2026-12-29 | **Sesión renovada con el uso (ADR-024, RNF-26):** sin rutas nuevas. Cualquier respuesta a una petición con sesión puede traer las cookies `token` y `csrf_token` renovadas (como mucho una vez por minuto); el JWT agrega `ini`. Nuevo 401 «Tu sesión llegó a su tiempo máximo. Inicia sesión de nuevo.» | RNF-26 |
| 1.10 | 2026-12-26 | **Iteración 11, paso 4 (por revisar):** `GET /pomodoros` (resumen del rango, paginado, con `total_segundos`) y `GET /pomodoros/exportar` (archivo CSV o JSON, ADR-020 aceptada). CSV `Fecha;Hora de inicio;Hora de fin;Minutos;Horas;Tarea;Estado de la tarea;Resultado` con coma decimal; JSON con `duracion_segundos` exacto, `duracion_minutos` y `duracion_horas`. Un parámetro desconocido es 400 | RF-46, RF-47, RNF-21 |
| 1.9 | 2026-12-24 | **Iteración 11, paso 3 (backend, por revisar):** configuración del pomodoro (ADR-021). `POST …/pomodoros` acepta un cuerpo opcional `{ configuracion, guardar_en }` o `{ restablecer: true }`; nuevo `GET /tareas/{uuid}/configuracion-pomodoro`; la sesión trae `pomodoros_por_ciclo` y, si quedó completada, `descanso_largo`; la duración y el descanso salen de la copia de cada sesión | RF-40, RF-43, RF-44, RF-50, RF-51, RN-07, RN-09, RN-12, RN-13 |
| 1.8 | 2026-12-22 | **Iteración 11, paso 2:** iniciar, consultar el activo y terminar un pomodoro; tiempo invertido en el detalle de la tarea; `meta.pomodoro_terminado` al eliminar o completar una tarea con el pomodoro en curso. Resumen y exportación llegan en el paso 4 | RF-13, RF-16, RF-40 a RF-45, RN-07 a RN-09, RN-11, RN-12 |
| 1.7 | 2026-12-19 | **Etapa 7, paso 3:** mensaje del login fallido igual al mockup P-01 ("…Revisa los datos e intenta de nuevo."); páginas web protegidas por sesión (303 y página 401) | RF-05, RF-35 |
| 1.6 | 2026-12-19 | **Etapa 7, paso 2:** token CSRF (403), límite de intentos (429 con `Retry-After`) y `log_accesos` implementados. Registro: 5 cuentas creadas por hora por IP; login: 5 fallidos cada 15 min por IP + correo | RNF-06, RNF-19, RNF-20 |

---

## Estado de implementación

| Endpoint | Estado |
|---|---|
| `GET /api/v1/salud` | ✅ Etapa 2 |
| `GET/POST /api/v1/tareas`, `GET/PATCH/DELETE /api/v1/tareas/{uuid}` | ✅ Etapas 2 y 3: validación completa y errores en JSON. Datos en MySQL/MariaDB (etapa 6). **Exigen sesión** desde la etapa 7: cada usuario solo ve y modifica sus tareas |
| `buscar`, `orden` y `dir` en `GET /api/v1/tareas` | ✅ Iteración 5B; en SQL desde la etapa 6 |
| `POST /api/v1/auth/registro`, `login`, `logout`, `GET /api/v1/auth/me` | ✅ Etapa 7, paso 1 |
| Token CSRF (403), límite de intentos (429) y `log_accesos` | ✅ Etapa 7, paso 2 |
| Páginas web protegidas por sesión (`/`, `login.html`, `registro.html`) | ✅ Etapa 7, paso 3 |
| `GET /api/v1/configuracion` y registro cerrado por variable | ✅ Iteración 9, preparación |
| `POST /api/v1/tareas/{uuid}/pomodoros`, `GET /api/v1/pomodoros/activo`, `POST /api/v1/pomodoros/{uuid}/terminar` | ✅ Iteración 11, paso 2 (configuración en el paso 3) |
| `GET /api/v1/tareas/{uuid}/configuracion-pomodoro` | ✅ Iteración 11, paso 3 |
| `GET /api/v1/pomodoros`, `GET /api/v1/pomodoros/exportar` | ✅ Iteración 11, paso 4 |

Para probarlos: [`api.http`](api.http) (extensión REST Client de VS Code) o curl.

## Convenciones

- Base: `/api/v1`. Solo JSON (`Content-Type: application/json; charset=utf-8`). Nombres de campos en `snake_case`.
- Autenticación (etapa 7): cookie `token` (JWT, `HttpOnly`) que el navegador envía solo. Sin sesión → **401**.
- CSRF (etapa 7, ADR-014): todo `POST`, `PATCH` y `DELETE` con sesión (tareas y logout) lleva la cabecera `X-CSRF-Token` con el valor de la cookie `csrf_token`. Si falta, no coincide o no es de ese usuario → **403** "Tu sesión no es válida. Recarga la página." Registro y login no lo llevan (todavía no hay sesión). `GET /auth/me` entrega un token nuevo si falta.
- Propiedad y estado: una tarea de otro usuario, eliminada (inactiva) o inexistente responde **404** con el mismo mensaje (RN-01, RN-04).
- Fechas solas como `AAAA-MM-DD`; fechas con hora en ISO 8601 con la zona de Colombia (`2026-12-09T21:03:20-05:00`).
- Tamaño máximo del cuerpo: 1 MB.
- Textos en **UTF-8**. Si el título, la descripción o `buscar` traen caracteres que no se pudieron leer (`�`, U+FFFD, lo que deja un texto enviado en otra codificación) → **400** con "El texto tiene caracteres que no se pudieron leer. Envíalo con codificación UTF-8.". Al probar con curl en Git Bash (Windows), escribe las tildes como `\u00f3` dentro del JSON: curl de Windows daña la "ó" escrita directamente en el argumento.

**Formato de respuesta** (siempre con `responderExito` / `responderError`):

```json
{ "ok": true, "mensaje": "Tarea creada.", "datos": { … } }
{ "ok": true, "datos": [ … ], "meta": { "pagina": 1, "por_pagina": 20, "total": 35, "total_paginas": 2 } }
{ "ok": false, "mensaje": "Revisa los datos marcados.", "errores": { "titulo": "El título es obligatorio." } }
{ "ok": false, "mensaje": "No encontramos esa tarea." }
```

`mensaje` va listo para el toast; `errores`, listo para el help text de cada campo. Cuando el problema es del cuerpo completo (no es un objeto, o no trae ningún campo), la clave es `errores.cuerpo`.

| Código | Cuándo | Desde |
|---|---|---|
| 200 | Consulta, edición, eliminación (lógica) o acción correcta | Etapa 2 |
| 201 | Registro creado | Etapa 2 |
| 400 | Datos inválidos (con `errores` por campo), filtro desconocido o JSON mal formado | Etapa 3 |
| 401 | Sin sesión, sesión vencida o credenciales incorrectas | Etapa 7 |
| 403 | Falta el token CSRF o no es válido; o el registro está cerrado (`REGISTRO_ABIERTO=false`, desde la iteración 9) | Etapa 7 |
| 404 | La ruta no existe, o el registro no existe, está inactivo o es de otro usuario. Si la ruta no existe y quien pide es el navegador (`Accept: text/html`), se responde la página 404 de Tareas en lugar del JSON (ADR-016) | Etapa 3 |
| 405 | La ruta existe pero no acepta ese método (incluye la cabecera `Allow`) | Etapa 3 |
| 409 | Correo ya registrado | Etapa 7 |
| 409 | «Otra operación cambió estos datos al mismo tiempo. Intenta de nuevo.»: dos operaciones sobre los mismos datos a la vez; la que perdió se deshizo entera y se puede repetir | Iteración 9 (1.12) |
| 413 | Cuerpo mayor a 1 MB | Etapa 3 |
| 415 | El cuerpo no es JSON (formulario, texto) o no está en UTF-8 | Etapa 3 |
| 429 | Demasiados intentos (con la cabecera `Retry-After`) | Etapa 7 |
| 500 | Error interno: mensaje genérico; el detalle va a `storage/logs/` | Etapa 3 |
| 503 | Servicio o base de datos no disponible | Etapa 6 |

**Objeto `tarea`** (campos permitidos en la salida):
```json
{
  "id": "e10e59c2-c318-43a6-a58c-20afeeb5e9ac",
  "titulo": "Estudiar Express",
  "descripcion": "Routers",
  "prioridad": "alta",
  "fecha_inicio": "2026-12-01",
  "fecha_fin_estimada": "2026-12-12",
  "completada": false,
  "completada_en": null,
  "vencida": false,
  "creado_en": "2026-12-09T21:03:20-05:00",
  "actualizado_en": null
}
```
- `id` es el **uuid** público. Nunca se devuelven el id interno, `usuario_id` ni `estado`.
- `completada_en`: fecha y hora real de cierre; la pone el servidor al completar y la borra al reabrir (RN-06).
- `vencida`: calculado por el servidor; `true` si está pendiente y la fecha fin estimada es anterior a hoy en Colombia (RN-05).
- `actualizado_en` es `null` hasta el primer cambio.

---

## Tareas

### GET /api/v1/tareas — Listar, buscar y ordenar tareas (RF-11, RF-12, RF-18, RF-19, RF-25, RF-26)
- Rol: Usuario registrado
- Parámetros de consulta (cualquier otro responde 400):

| Parámetro | Valores | Defecto |
|---|---|---|
| completada | `true` (completadas) o `false` (pendientes) | Todas |
| buscar | Texto de hasta 100 caracteres que aparezca en el título o la descripción, sin distinguir mayúsculas ni tildes. Vacío = sin búsqueda | Sin búsqueda |
| orden | `titulo`, `prioridad` o `fecha_fin_estimada` | Orden por defecto (abajo) |
| dir | `asc` o `desc`; solo junto con `orden` | `asc` |
| pagina | Entero ≥ 1 | 1 |
| por_pagina | Entero ≥ 1; si es mayor a 100 se usa 100 | 20 |

- Orden por defecto (sin `orden`): pendientes primero; luego por fecha fin estimada ascendente (las que no tienen van al final de su grupo); luego por fecha de inicio; luego las más antiguas.
- Con `orden`: por esa columna y, en los empates, el orden por defecto. `prioridad` ordena por importancia (`asc`: baja → media → alta). Con `fecha_fin_estimada`, las tareas sin fecha fin van al final en las dos direcciones.
- `buscar`, `completada` y la paginación se combinan: `meta.total` cuenta solo las tareas que cumplen todo.
- Ejemplo: `GET /api/v1/tareas?buscar=arriendo&orden=prioridad&dir=desc&pagina=1`
- Respuesta 200: `{ "ok": true, "datos": [ tarea, … ], "meta": { "pagina", "por_pagina", "total", "total_paginas" } }`
- Errores: 400 (`errores` indica cada parámetro inválido), 401

### GET /api/v1/tareas/{uuid} — Ver detalle (RF-13, RF-17)
- Rol: Usuario registrado
- Respuesta 200: `{ "ok": true, "datos": tarea }`, con el **tiempo invertido** *(iteración 11)*: `tiempo_invertido_segundos`, `pomodoros_completados` y `pomodoros_interrumpidos`. Solo suman las sesiones terminadas; antes de sumar se cierra el pomodoro vencido (RN-09). La lista no trae estos campos.
- Errores: 401, 404 ("No encontramos esa tarea.")

### POST /api/v1/tareas — Crear tarea (RF-10, RF-20 a RF-24)
- Rol: Usuario registrado
- Cuerpo (otros campos se ignoran):

| Campo | Tipo | Obligatorio | Límites | Mensaje si no cumple |
|---|---|---|---|---|
| titulo | texto | Sí | 1 a 150 caracteres, sin contar los espacios de los extremos | "El título es obligatorio." / "El título admite máximo 150 caracteres (tiene N)." |
| descripcion | texto o `null` | No | Máx. 1000 caracteres; en blanco se guarda como `null` | "La descripción admite máximo 1000 caracteres (tiene N)." |
| prioridad | texto | No | `baja`, `media`, `alta` (por defecto `media`) | "Elige una prioridad: baja, media o alta." |
| fecha_inicio | texto | No (por defecto hoy) | `AAAA-MM-DD`, fecha real; no puede ser `null` | "La fecha de inicio debe ser una fecha real con formato AAAA-MM-DD (ej. 2026-12-31)." |
| fecha_fin_estimada | texto o `null` | No | `AAAA-MM-DD`, fecha real, ≥ `fecha_inicio` | "No puede ser anterior a la fecha de inicio (AAAA-MM-DD)." |

- La tarea nace pendiente (`completada: false`, `completada_en: null`) y activa (RN-03).
- Respuesta 201: `{ "ok": true, "mensaje": "Tarea creada.", "datos": tarea }`
- Errores: 400, 401, 403, 409 *(1.14)* «La demo permite hasta 30 tareas, contando las eliminadas.» (solo cuentas demo, RF-57), 413, 415

### PATCH /api/v1/tareas/{uuid} — Editar, completar o reabrir (RF-14, RF-15, RF-17)
- Rol: Usuario registrado
- Cuerpo: **solo los campos que cambian** (al menos uno). Mismos límites que en POST, más:

| Campo | Tipo | Regla |
|---|---|---|
| fecha_inicio | texto | No puede quedar vacía ni ser posterior a la fecha fin estimada actual |
| fecha_fin_estimada | texto o `null` | `null` la quita |
| completada | booleano | `true` completa la tarea y guarda `completada_en`; `false` la reabre y borra `completada_en` |

- El rango de fechas se revisa con los valores que quedarían después del cambio. El error se marca en el campo que se envió.
- Respuesta 200: `{ "ok": true, "mensaje": "Tarea actualizada.", "datos": tarea }`. Si solo se envía `completada`, el mensaje es "Tarea completada." o "Tarea marcada como pendiente.".
- *(Iteración 11, RN-11)* Al **completar** una tarea con el pomodoro en curso, el pomodoro se termina en la misma operación y la respuesta trae `meta.pomodoro_terminado` (una sesión terminada). Reabrir o editar otros campos no toca las sesiones.
- Errores: 400 (sin campos: `errores.cuerpo`; o campos inválidos), 401, 403, 404, 415

### DELETE /api/v1/tareas/{uuid} — Eliminar tarea (RF-16, RF-17)
- Rol: Usuario registrado
- Eliminación **lógica** (ADR-010): la tarea pasa a `estado = 'inactivo'`, deja de aparecer y responde 404 de ahí en adelante. No se puede restaurar en la v1.
- Respuesta 200: `{ "ok": true, "mensaje": "Tarea eliminada." }`
- *(Iteración 11, RN-11)* Sus sesiones de pomodoro **se conservan**. Si tenía el pomodoro en curso, se termina en la misma operación y la respuesta trae `meta.pomodoro_terminado`.
- Errores: 401, 403, 404

---

## Pomodoro (iteración 11)

Todos exigen sesión (401) y los `POST`, el token CSRF (403). **Ninguno acepta horas ni segundos:** inicio, fin y duración salen del reloj de la base de datos (RN-07, ADR-019); si el cliente envía tiempos, se ignoran. Desde 1.9, iniciar acepta la configuración **en minutos** y el ciclo (ver abajo). Fechas en ISO 8601 con `-05:00`.

**Sesión en curso:**
```json
{ "id": "<uuid>", "tarea": { "id": "<uuid>", "titulo": "Pagar arriendo" },
  "inicio": "2026-12-21T09:00:00-05:00", "fin_planeado": "2026-12-21T09:25:00-05:00",
  "duracion_planeada_segundos": 1500, "resultado": "en_curso", "numero_en_ciclo": 2,
  "pomodoros_por_ciclo": 4, "segundos_restantes": 900, "ahora": "2026-12-21T09:10:00-05:00" }
```
`ahora` es la hora del servidor, para que el navegador corrija su reloj (RNF-22). `numero_en_ciclo` de `pomodoros_por_ciclo` es el «2 de 4» (RN-12): el contador es del usuario y del día, y cada completado usa el ciclo de **su** sesión (PA-15, opción A). `duracion_planeada_segundos` y `pomodoros_por_ciclo` son la **copia** que guardó la sesión al iniciar: cambiar la configuración después no los cambia.

**Sesión terminada:** lo mismo sin `segundos_restantes` ni `ahora`, más `fin` y `duracion_segundos` (nunca más que la planeada). `resultado` es `completado` o `interrumpido`. Si quedó `completado`, también `completados_en_ciclo`, `descanso_largo` (`true` si llegó a su ciclo) y `descanso_minutos` (el corto o el largo **de esa sesión**: con los de fábrica, 5 o 15).

### GET /api/v1/tareas/{uuid}/configuracion-pomodoro — Configuración que aplica (RF-50, RN-13)
- Para llenar el modal «Tomar tiempo». Prioridad: valores **propios** de la tarea > **generales** del usuario > **fábrica**.
- Respuesta 200:
```json
{ "ok": true, "datos": {
  "valores": { "trabajo_minutos": 40, "descanso_minutos": 10, "descanso_largo_minutos": 20, "pomodoros_por_ciclo": 3 },
  "origen": "tarea",
  "generales": { "trabajo_minutos": 30, "descanso_minutos": 5, "descanso_largo_minutos": 15, "pomodoros_por_ciclo": 4 },
  "fabrica": { "trabajo_minutos": 25, "descanso_minutos": 5, "descanso_largo_minutos": 15, "pomodoros_por_ciclo": 4 },
  "limites": { "trabajo_minutos": { "min": 1, "max": 120 }, "descanso_minutos": { "min": 1, "max": 60 },
               "descanso_largo_minutos": { "min": 1, "max": 60 }, "pomodoros_por_ciclo": { "min": 2, "max": 10 } } } }
```
  `origen` es `tarea`, `usuario` o `fabrica`. `generales` es `null` si el usuario no tiene; sirve para el texto de «Restablecer valores».
- Errores: 401, 404 ("No encontramos esa tarea.": de otro usuario, eliminada o inexistente)

### POST /api/v1/tareas/{uuid}/pomodoros — Iniciar un pomodoro (RF-40, RF-41, RF-51)
- La tarea debe ser del usuario, estar activa y pendiente. Solo un pomodoro en curso por usuario, aunque tenga varias pestañas (lo garantiza un índice único de la base, RN-08).
- **Cuerpo opcional** (desde 1.9):
  - sin cuerpo: usa la configuración guardada;
  - `{ "configuracion": { "trabajo_minutos": 30, "descanso_minutos": 5, "descanso_largo_minutos": 15, "pomodoros_por_ciclo": 4 }, "guardar_en": "tarea" | "todas" }`: `tarea` guarda los valores solo en esta tarea; `todas` los guarda como generales y quita los propios de esta tarea (las demás con valores propios los conservan);
  - `{ "restablecer": true }`: la tarea deja sus valores propios y arranca con los generales (o los de fábrica).
- Guardar e iniciar es **una sola transacción**: si el inicio falla (404 o 409), la configuración no se guarda.
- Los demás campos se ignoran (`inicio`, `fin`, `duracion_planeada_segundos`, `resultado`…).
- Respuesta 201: `{ "ok": true, "mensaje": "Pomodoro iniciado.", "datos": sesión en curso }`
- Errores: 400 ("Revisa la configuración del pomodoro.", con el campo: `errores["configuracion.trabajo_minutos"]`: "Escribe un número entero de 1 a 120."; `guardar_en`; `restablecer`), 401, 403, 404 ("No encontramos esa tarea."), 409 ("Esta tarea ya está completada. Reábrela para trabajar en ella." / "Ya tienes un pomodoro en curso en «Pagar arriendo»."), 415

### GET /api/v1/pomodoros/activo — Pomodoro en curso (RF-42, RF-43, RF-45)
- Para recuperar el temporizador al recargar, abrir otra pestaña o volver a iniciar sesión.
- Antes de responder cierra el pomodoro **vencido** (más tiempo que su duración planeada) como `completado` con esa duración: 1500 s con los de fábrica, 3000 s si se inició con 50 min (RN-09). Si lo cerró en esta consulta, lo informa **una sola vez** en `meta.cerrado`, para el aviso «terminó mientras no estabas».
- Respuesta 200: `{ "ok": true, "datos": sesión en curso | null, "meta"?: { "cerrado": sesión terminada } }`
- Errores: 401

### POST /api/v1/pomodoros/{uuid}/terminar — Terminar (RF-44)
- La duración la calcula el servidor: `interrumpido` antes de su duración planeada, `completado` desde ella (nunca más). Un pomodoro vencido que se termina sin consultar antes el activo queda `completado` con su duración planeada, no da 409.
- Respuesta 200: `{ "ok": true, "mensaje": "Pomodoro completado." | "Pomodoro terminado.", "datos": sesión terminada }`
- Errores: 401, 403, 404 ("No encontramos ese pomodoro."), 409 ("Este pomodoro ya terminó.": por ejemplo, si otra pestaña lo terminó primero)

### GET /api/v1/pomodoros — Resumen de un rango (RF-47)
- Parámetros: `desde` y `hasta` (`AAAA-MM-DD`, días de Colombia, los dos incluidos; sin ellos, del 1 del mes actual a hoy), `pagina` y `por_pagina` (20; máx. 100). Cualquier otro parámetro es 400: los tiempos siempre son los del usuario de la sesión.
- Antes de responder cierra el pomodoro vencido (RN-09). Solo sesiones terminadas, también las de tareas completadas o eliminadas.
- Respuesta 200:
```json
{ "ok": true,
  "datos": [ { "id": "<uuid>", "tarea": { "id": "<uuid>", "titulo": "Diseño del logo", "estado": "pendiente" },
               "inicio": "2026-12-21T09:00:00-05:00", "fin": "2026-12-21T09:25:00-05:00",
               "duracion_segundos": 1500, "resultado": "completado" } ],
  "meta": { "desde": "2026-12-01", "hasta": "2026-12-21", "pagina": 1, "por_pagina": 20,
            "total": 12, "total_paginas": 1, "total_segundos": 18000 } }
```
  `tarea.estado` es `pendiente`, `completada` o `eliminada`.
- Errores: 400 ("Revisa las fechas.", con el campo: `hasta`: "No puede ser anterior a «Desde» (2026-12-22).", "El rango admite máximo 366 días (tiene 367).", "Falta la fecha «Hasta». Envía desde y hasta juntos, o ninguno."; `desde`: "Escribe una fecha real con formato AAAA-MM-DD (ej. 2026-12-01)."; un parámetro de más: "Este parámetro no existe."), 401

### GET /api/v1/pomodoros/exportar — Descargar los tiempos (RF-46, RNF-21, ADR-020)
- **Responde un archivo, no el sobre `{ ok, datos }`** (la única excepción de la API, ADR-020). Los errores sí son JSON.
- Parámetros: `formato` (`csv` por defecto, o `json`), `desde` y `hasta` como en el resumen.
- Cabeceras: `Content-Disposition: attachment; filename=tiempos-2026-12-01-a-2026-12-21.csv`, `Cache-Control: no-store`, `Content-Type: text/csv; charset=utf-8` o `application/json; charset=utf-8`.
- **CSV** para Excel en español: UTF-8 con BOM, `;`, líneas con `\r\n`, **coma decimal**; Minutos con 2 decimales y Horas con 4, sin comillas; textos entre comillas; un texto que empieza por `=`, `+`, `-` o `@` (también con espacios antes), tabulador o retorno de carro va con `'` delante.
```
Fecha;Hora de inicio;Hora de fin;Minutos;Horas;Tarea;Estado de la tarea;Resultado
2026-12-21;09:00:00;09:25:00;25,00;0,4167;"Diseño del logo";"Pendiente";"Completado"
2026-12-21;10:02:10;10:08:28;6,30;0,1050;"'=HYPERLINK(""http://x"")";"Eliminada";"Interrumpido"
2026-12-21;23:50:00;00:15:00;25,00;0,4167;"Cierre de mes";"Completada";"Completado"
```
  «Fecha» es el día en que empezó la sesión (la última fila terminó el 22).
- **JSON:**
```json
{ "exportado_en": "2026-12-21T18:00:00-05:00", "desde": "2026-12-01", "hasta": "2026-12-21",
  "total_sesiones": 1, "total_segundos": 378,
  "sesiones": [ { "fecha": "2026-12-21", "inicio": "2026-12-21T10:02:10-05:00", "fin": "2026-12-21T10:08:28-05:00",
                  "duracion_segundos": 378, "duracion_minutos": 6.3, "duracion_horas": 0.105,
                  "tarea": "Diseño del logo", "tarea_id": "<uuid>", "estado_tarea": "pendiente", "resultado": "interrumpido" } ] }
```
- Un rango sin sesiones responde 200 con solo el encabezado (CSV) o `"sesiones": []` (JSON).
- Errores (JSON, sin archivo): 400 (los del resumen, más `formato`: "Elige el formato: csv (para Excel) o json."), 401

---

## Autenticación (etapa 7)

**Rutas con sesión** (`/tareas/*`, `logout`, `me`): sin cookie, con un token alterado, vencido o de una cuenta inactiva responden **401** y el servidor borra la cookie inválida. Mensajes: "Inicia sesión para continuar.", "Tu sesión terminó por inactividad. Inicia sesión de nuevo." o "Tu sesión no es válida. Inicia sesión de nuevo."

### POST /api/v1/auth/registro — Registrar usuario (RF-01 a RF-03)
- Rol: Visitante
- Cuerpo:

| Campo | Tipo | Obligatorio | Límites |
|---|---|---|---|
| nombre | texto | Sí | 2 a 100 caracteres; solo letras (con tildes y ñ) y espacios; los espacios repetidos se juntan |
| correo | texto | Sí | Formato de correo, máx. 150; se guarda en minúsculas (RN-02); único |
| password | texto | Sí | 8 a 72 caracteres (RF-03); máximo 72 **bytes**, porque bcrypt no usa más (una tilde o una ñ ocupan 2). Nunca se recorta |

- Respuesta 201: `{ "ok": true, "mensaje": "Cuenta creada.", "datos": { "id": "<uuid>", "nombre": "Ana", "correo": "ana@correo.com" } }`
- **No inicia sesión:** después de registrarse se hace login (la interfaz lo hace sola en el paso 3).
- Errores: 400 (también `errores.correo`: "Ese correo está reservado para la demo. Usa tu propio correo." con el dominio `@demo.invalid`, RN-14), 409 (`errores.correo`: "Ya existe una cuenta con este correo. Inicia sesión o usa otro correo."), 429 después de 5 cuentas creadas en una hora desde la misma IP
- **Registro cerrado (RF-53, ADR-023):** con `REGISTRO_ABIERTO=false` responde **403** `{ "ok": false, "mensaje": "El registro de cuentas está cerrado en esta versión." }` antes de revisar el cuerpo y sin gastar el límite de 5 por hora. Si la variable falta, el registro está cerrado en producción y abierto en local

### POST /api/v1/auth/login — Iniciar sesión (RF-04 a RF-06)
- Rol: Visitante
- Cuerpo: `correo` (texto, obligatorio) y `password` (texto, obligatorio)
- Respuesta 200: `{ "ok": true, "mensaje": "Hola, Ana.", "datos": usuario }` + cookies `token` (`HttpOnly; SameSite=Strict`) y `csrf_token` (`SameSite=Strict`, legible por JavaScript), ambas `Secure` en producción
- Errores: 400 (falta el correo o la contraseña), 401 "Correo o contraseña incorrectos. Revisa los datos e intenta de nuevo." (el mismo mensaje y el mismo tiempo de respuesta si el correo no existe, la contraseña está mal o la cuenta está inactiva), 429 "Demasiados intentos. Espera N minutos e intenta de nuevo." después de 5 intentos fallidos en 15 minutos para el mismo correo desde la misma IP (los correctos no cuentan)
- La cookie `token` lleva un JWT HS256 con el uuid del usuario (`sub`) y la hora del inicio de sesión (`ini`, *1.17*), y vence con `JWT_EXPIRES_IN` (2 h): `Max-Age` igual a la duración del token
- *(1.17, ADR-024)* **Se renueva con el uso:** cualquier respuesta a una petición con sesión puede traer `token` y `csrf_token` otra vez (como mucho una vez por minuto), con 2 h más desde ese momento y sin pasar de 12 h desde el inicio (`SESION_MAXIMA`); `csrf_token` conserva su valor. Pasado el tope, 401 «Tu sesión llegó a su tiempo máximo. Inicia sesión de nuevo.». La demo no se renueva
- Registra `login_exitoso` o `login_fallido` en `log_accesos` (RNF-19)
- **Nunca entra a una cuenta demo** (RN-14): responde el mismo 401, aunque se conociera su contraseña

### POST /api/v1/auth/demo — Probar la demo (RF-55 a RF-57) *(1.14)*
- Rol: Visitante. Sin cuerpo, pero con `Content-Type: application/json` (la interfaz envía `{}`); no lleva token CSRF
- Respuesta 201: `{ "ok": true, "mensaje": "Demo lista.", "datos": { "id": "<uuid>", "nombre": "Visitante", "correo": "demo-…@demo.invalid", "es_demo": true, "vence_en": "2026-12-28T17:45:00-05:00" } }` + cookies `token` y `csrf_token` como en el login, con `Max-Age` igual a `DEMO_DURACION` (2 h). La demo trae 8 tareas y 5 pomodoros de ejemplo (RF-56)
- Respuesta 200 «Sigues en tu demo.»: ya había una demo vigente en esta sesión; misma cuenta, sin cookies nuevas
- Errores:
  - 403 «La demo no está disponible en esta versión.» con `DEMO_ACTIVA=false` (lo que pasa si la variable falta)
  - 409 «Ya tienes una sesión iniciada con tu cuenta. Cierra sesión para probar la demo.»
  - 415 sin `Content-Type: application/json`, aunque no haya cuerpo
  - 429 «Ya creaste varias demos. Espera N minutos.» con `Retry-After`, después de `DEMO_POR_IP` (5) demos creadas en una hora desde la misma IP
  - 503 «La demo está llena en este momento. Intenta en unos minutos.» con `DEMO_MAXIMO_ACTIVAS` (50) demos vigentes
- Registra `demo_creada` en `log_accesos`. Una demo vencida o una cookie inválida no impiden crear otra: la cookie nueva reemplaza a la vieja

### POST /api/v1/auth/logout — Cerrar sesión (RF-07)
- Rol: Usuario registrado
- Respuesta 200: `{ "ok": true, "mensaje": "Sesión cerrada." }` (borra las cookies y registra `logout`)
- Errores: 401, 403

### GET /api/v1/auth/me — Usuario actual (RF-08)
- Rol: Usuario registrado
- Respuesta 200: `{ "ok": true, "datos": { "id": "<uuid>", "nombre": "Ana", "correo": "ana@correo.com", "es_demo": false, "vence_en": null } }`
- *(1.13, RF-54)* Una cuenta demo responde `"es_demo": true` y `"vence_en": "2026-12-28T15:45:00-05:00"`, para el aviso de la demo.
- Errores: 401. Una demo vencida recibe **401** «La demo terminó. Puedes empezar otra desde la página de inicio.» en esta y en cualquier ruta con sesión, aunque su JWT siga vigente: se borran las cookies y se registra `sesion_expirada` con el detalle «demo vencida» (RN-14).
- *(1.15, ADR-022)* Cuando la limpieza ya borró la demo (vencida hace más de 5 minutos, revisada cada 15), su cookie recibe el 401 de una sesión inválida, «Tu sesión no es válida. Inicia sesión de nuevo.». La interfaz trata los dos 401 igual.

### Páginas web y sesión (RF-35)
No son de la API, pero dependen de la misma cookie. El servidor las revisa antes de entregarlas (`Cache-Control: no-store`):

| Petición | Sin sesión | Sesión vencida o alterada | Con sesión |
|---|---|---|---|
| `GET /` o `/index.html` | 303 → `/login.html` | 401 con la página "Tu sesión expiró" (y borra la cookie) | 200, la lista |
| `GET /login.html`, `/registro.html` | 200 | 200 | 303 → `/` |

En la interfaz, una respuesta 401 de la API lleva a `/errores/401.html`; un 403 pide un token CSRF nuevo con `GET /auth/me` y reintenta una vez antes de ir a `/errores/403.html`.

---

## Operación

### GET /api/v1/salud — Estado del servicio
- Rol: cualquiera
- Respuesta 200: `{ "ok": true, "datos": { "estado": "en_linea", "version": "0.3.0" } }`. Sin datos internos.
- Errores: 405 (otro método), 503 si la base de datos no responde (desde la etapa 6)

### GET /api/v1/configuracion — Qué permite esta instalación (RF-53, ADR-023)
- Rol: cualquiera, sin sesión
- Respuesta 200: `{ "ok": true, "datos": { "registro_abierto": false, "demo_activa": true, "demo_duracion_segundos": 7200 } }`. `demo_activa` *(1.14)* dice si se muestra «Probar la demo»; `demo_duracion_segundos` *(1.16)* cuánto dura cada demo (`DEMO_DURACION`), para su ayuda «… que se borra en 2 horas.», y es `null` con la demo apagada. Solo opciones públicas; nunca secretos, la base ni el entorno. La usan `login.html` (para mostrar u ocultar «Regístrate») y `registro.html` (formulario o «Registro cerrado»)
- Errores: 405 (otro método)

---

## Preguntas abiertas

| ID | Pregunta | Afecta |
|---|---|---|
| ~~PA-02~~ | Resuelta: estándar de APIs → ADR-011 | — |
| ~~PA-11~~ | Resuelta: fechas de la tarea → ADR-013 | — |
| ~~PA-12~~ | Resuelta: contraseña de 8 a 72 caracteres (estándar de backend §4) → RF-03 | — |
| ~~PA-13~~ | Resuelta: token CSRF → ADR-014 | — |

Ninguna pendiente en este documento.
