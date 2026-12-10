# API — task-manager-web

| Versión | Fecha | Estado | Autor |
|---|---|---|---|
| 1.1 | 2026-12-09 | En revisión | Eduar Corrales — Shonna Tech |

## Control de versiones

| Versión | Fecha | Cambios | Requisitos afectados |
|---|---|---|---|
| 1.0 | 2026-12-09 | Versión inicial, tomada de `03-sdd.md` §5 y `02-srs.md` §3. Ningún endpoint implementado | RF-01 a RF-24 |
| 1.1 | 2026-12-09 | Formato del estándar de APIs Shonna (ADR-011): `/api/v1`, `{ ok, mensaje, datos, meta, errores }`, `uuid`, `PATCH` para editar y completar, paginación, `DELETE` lógico con 200 (ADR-010). Columna **Estado** por endpoint: los de tareas y salud ya funcionan en memoria (etapa 2) | RF-10 a RF-19 |

---

## Estado de implementación

| Endpoint | Estado |
|---|---|
| `GET /api/v1/salud` | ✅ Etapa 2 |
| `GET/POST /api/v1/tareas`, `GET/PATCH/DELETE /api/v1/tareas/{uuid}` | ✅ Etapa 2, **en memoria** (los datos se pierden al reiniciar) y con un usuario fijo de desarrollo. Validación completa en la etapa 3 |
| `/api/v1/auth/*` | ⏳ Etapa 7 |

Para probarlos: [`api.http`](api.http) (extensión REST Client de VS Code) o curl.

## Convenciones

- Base: `/api/v1`. Solo JSON (`Content-Type: application/json; charset=utf-8`). Nombres de campos en `snake_case`.
- Autenticación (desde la etapa 7): cookie `token` (JWT, `HttpOnly`) que el navegador envía solo. Sin sesión → **401**.
- Propiedad y estado: una tarea de otro usuario, eliminada (inactiva) o inexistente responde **404** con el mismo mensaje (RN-01, RN-04).
- Fechas con hora en ISO 8601 con zona de Colombia (`2026-12-09T21:03:20-05:00`); fechas solas como `AAAA-MM-DD`.
- Tamaño máximo del cuerpo: 1 MB.

**Formato de respuesta** (siempre con `responderExito` / `responderError`):

```json
{ "ok": true, "mensaje": "Tarea creada.", "datos": { … } }
{ "ok": true, "datos": [ … ], "meta": { "pagina": 1, "por_pagina": 20, "total": 35, "total_paginas": 2 } }
{ "ok": false, "mensaje": "Revisa los datos marcados.", "errores": { "titulo": "El título es obligatorio." } }
{ "ok": false, "mensaje": "No encontramos esa tarea." }
```

`mensaje` va listo para el toast; `errores`, listo para el help text de cada campo.

| Código | Cuándo |
|---|---|
| 200 | Consulta, edición, eliminación (lógica) o acción correcta |
| 201 | Registro creado |
| 400 | Datos inválidos (con `errores` por campo), filtro desconocido o JSON mal formado |
| 401 | Sin sesión, sesión vencida o credenciales incorrectas |
| 404 | No existe, está inactivo o es de otro usuario |
| 405 | Método no permitido en esa URL (etapa 3) |
| 409 | Correo ya registrado |
| 413 | Cuerpo mayor a 1 MB |
| 429 | Demasiados intentos (con cabecera `Retry-After`) |
| 500 | Error interno (mensaje genérico; el detalle solo va al log) |
| 503 | Servicio o base de datos no disponible |

**Objeto `tarea`** (campos permitidos en la salida):
```json
{
  "id": "e10e59c2-c318-43a6-a58c-20afeeb5e9ac",
  "titulo": "Estudiar Express",
  "descripcion": "Routers",
  "prioridad": "alta",
  "fecha_limite": "2026-12-12",
  "completada": false,
  "creado_en": "2026-12-09T21:03:20-05:00",
  "actualizado_en": null
}
```
`id` es el **uuid** público. Nunca se devuelven el id interno, `usuario_id` ni `estado`. `actualizado_en` es `null` hasta el primer cambio.

---

## Tareas

### GET /api/v1/tareas — Listar tareas (RF-11, RF-12, RF-18, RF-19)
- Rol: Usuario registrado
- Parámetros de consulta (cualquier otro responde 400):

| Parámetro | Valores | Defecto |
|---|---|---|
| completada | `true` (completadas) o `false` (pendientes) | Todas |
| pagina | Entero ≥ 1 | 1 |
| por_pagina | Entero ≥ 1; si es mayor a 100 se usa 100 | 20 |

- Orden: pendientes primero; luego por fecha límite ascendente, con las tareas sin fecha al final (propuesta PA-11); luego las más antiguas primero.
- Respuesta 200: `{ "ok": true, "datos": [ tarea, … ], "meta": { "pagina", "por_pagina", "total", "total_paginas" } }`
- Errores: 400 (`errores` indica cada parámetro inválido), 401

### GET /api/v1/tareas/{uuid} — Ver detalle (RF-13, RF-17)
- Rol: Usuario registrado
- Respuesta 200: `{ "ok": true, "datos": tarea }`
- Errores: 401, 404 ("No encontramos esa tarea.")

### POST /api/v1/tareas — Crear tarea (RF-10, RF-20 a RF-24)
- Rol: Usuario registrado
- Cuerpo (otros campos se ignoran):

| Campo | Tipo | Obligatorio | Límites |
|---|---|---|---|
| titulo | texto | Sí | 1 a 150 caracteres (se quitan los espacios de los extremos) |
| descripcion | texto | No | Máx. 1000 caracteres |
| prioridad | texto | No | `baja`, `media`, `alta` (por defecto `media`) |
| fecha_limite | texto | No | `AAAA-MM-DD`, fecha real |

- La tarea nace pendiente (`completada: false`) y activa (RN-03).
- Respuesta 201: `{ "ok": true, "mensaje": "Tarea creada.", "datos": tarea }`
- Errores: 400, 401, 413
- *Etapa 2:* solo se valida que el título esté presente; los límites, la prioridad y la fecha se validan en la etapa 3.

### PATCH /api/v1/tareas/{uuid} — Editar, completar o reabrir (RF-14, RF-15, RF-17)
- Rol: Usuario registrado
- Cuerpo: **solo los campos que cambian** (al menos uno):

| Campo | Tipo | Límites |
|---|---|---|
| titulo | texto | 1 a 150 caracteres |
| descripcion | texto o `null` | Máx. 1000 caracteres |
| prioridad | texto | `baja`, `media`, `alta` |
| fecha_limite | texto o `null` | `AAAA-MM-DD`, fecha real |
| completada | booleano | `true` completa la tarea; `false` la reabre |

- Respuesta 200: `{ "ok": true, "mensaje": "Tarea actualizada.", "datos": tarea }`. Si solo se envía `completada`, el mensaje es "Tarea completada." o "Tarea marcada como pendiente.".
- Errores: 400 (sin campos, o campos inválidos), 401, 404

### DELETE /api/v1/tareas/{uuid} — Eliminar tarea (RF-16, RF-17)
- Rol: Usuario registrado
- Eliminación **lógica** (ADR-010): la tarea pasa a `estado = 'inactivo'`, deja de aparecer y responde 404 de ahí en adelante. No se puede restaurar en la v1.
- Respuesta 200: `{ "ok": true, "mensaje": "Tarea eliminada." }`
- Errores: 401, 404

---

## Autenticación (etapa 7)

### POST /api/v1/auth/registro — Registrar usuario (RF-01 a RF-03)
- Rol: Visitante
- Cuerpo:

| Campo | Tipo | Obligatorio | Límites |
|---|---|---|---|
| nombre | texto | Sí | 1 a 100 caracteres |
| correo | texto | Sí | Formato de correo, máx. 150; se guarda en minúsculas (RN-02); único |
| password | texto | Sí | Mín. 8 caracteres (máximo: PA-12) |

- Respuesta 201: `{ "ok": true, "mensaje": "Cuenta creada.", "datos": { "id": "<uuid>", "nombre": "Ana", "correo": "ana@correo.com" } }`
- Errores: 400, 409 (`errores.correo`: "Ya existe una cuenta con este correo."), 429

### POST /api/v1/auth/login — Iniciar sesión (RF-04 a RF-06)
- Rol: Visitante
- Cuerpo: `correo` (texto, obligatorio) y `password` (texto, obligatorio)
- Respuesta 200: `{ "ok": true, "datos": usuario }` + cabecera `Set-Cookie: token=…; HttpOnly; SameSite=Strict` (y `Secure` en producción)
- Errores: 400, 401 (el mismo mensaje si el correo o la contraseña son incorrectos), 429
- Registra `login_exitoso` o `login_fallido` en `log_accesos` (RNF-19)

### POST /api/v1/auth/logout — Cerrar sesión (RF-07)
- Rol: Usuario registrado
- Respuesta 200: `{ "ok": true, "mensaje": "Sesión cerrada." }` (borra la cookie y registra `logout`)
- Errores: 401

### GET /api/v1/auth/me — Usuario actual (RF-08)
- Rol: Usuario registrado
- Respuesta 200: `{ "ok": true, "datos": { "id": "<uuid>", "nombre": "Ana", "correo": "ana@correo.com" } }`
- Errores: 401

---

## Operación

### GET /api/v1/salud — Estado del servicio
- Rol: cualquiera
- Respuesta 200: `{ "ok": true, "datos": { "estado": "en_linea", "version": "0.2.0" } }`. Sin datos internos.
- Errores: 503 si la base de datos no responde (desde la etapa 6)

---

## Preguntas abiertas

| ID | Pregunta | Afecta |
|---|---|---|
| ~~PA-02~~ | Resuelta: estándar de APIs → ADR-011 | — |
| PA-11 | Orden de las tareas sin fecha y cuándo vence una tarea (`02-srs.md` §9) | GET `/tareas` |
| PA-12 | **Longitud máxima de la contraseña.** `bcrypt` solo usa los primeros 72 bytes: dos contraseñas que coinciden en esos 72 bytes valen igual. ¿Se limita a 72 caracteres (propuesta) o se acepta así? | RF-03, POST `/auth/registro` |
| PA-13 | Token CSRF (`03-sdd.md` §15) | Todas las peticiones que modifican datos |
