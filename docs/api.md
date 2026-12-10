# API — task-manager-web

| Versión | Fecha | Estado | Autor |
|---|---|---|---|
| 1.0 | 2026-12-09 | Borrador | Eduar Corrales — Shonna Tech |

## Control de versiones

| Versión | Fecha | Cambios | Requisitos afectados |
|---|---|---|---|
| 1.0 | 2026-12-09 | Versión inicial, tomada de `03-sdd.md` §5 y `02-srs.md` §3. Ningún endpoint está implementado todavía (empieza en la etapa 2) | RF-01 a RF-24 |

---

## Convenciones

- Base: `/api` (pendiente de PA-02: `/api/v1`).
- Formato: JSON (`Content-Type: application/json`), UTF-8.
- Autenticación: cookie `token` (JWT, `HttpOnly`), que el navegador envía solo. Sin sesión → **401**.
- Propiedad: una tarea de otro usuario responde **404**, nunca 403 (RN-01).
- Formato de error (pendiente de PA-02):

```json
{ "error": { "mensaje": "Datos inválidos", "detalles": { "titulo": "Es obligatorio" } } }
```

| Código | Cuándo |
|---|---|
| 200 / 201 / 204 | Éxito / creado / sin contenido |
| 400 | Datos inválidos; `detalles` indica cada campo |
| 401 | Sin sesión, sesión vencida o credenciales incorrectas |
| 404 | El recurso no existe o es de otro usuario |
| 409 | Correo ya registrado |
| 429 | Demasiados intentos de inicio de sesión |
| 500 | Error interno (sin detalles técnicos en producción) |
| 503 | La base de datos no responde (`/api/salud`) |

**Objeto `tarea`:**
```json
{
  "id": 7,
  "titulo": "Pagar arriendo",
  "descripcion": "Antes del día 5",
  "prioridad": "alta",
  "fecha_limite": "2026-12-05",
  "completada": false,
  "creado_en": "2026-12-01T14:30:00",
  "actualizado_en": "2026-12-01T14:30:00"
}
```

---

## Autenticación

### POST /api/auth/registro — Registrar usuario (RF-01 a RF-03)
- Rol: Visitante
- Cuerpo:

| Campo | Tipo | Obligatorio | Límites |
|---|---|---|---|
| nombre | texto | Sí | 1 a 100 caracteres |
| correo | texto | Sí | Formato de correo, máx. 150, único |
| password | texto | Sí | Mín. 8 caracteres (máximo: PA-12) |

- Respuesta 201: `{ "id": 1, "nombre": "Ana", "correo": "ana@correo.com" }`
- Errores: 400 (validación, con errores por campo), 409 (correo ya registrado)

### POST /api/auth/login — Iniciar sesión (RF-04 a RF-06)
- Rol: Visitante
- Cuerpo:

| Campo | Tipo | Obligatorio | Límites |
|---|---|---|---|
| correo | texto | Sí | Formato de correo |
| password | texto | Sí | — |

- Respuesta 200: `{ "id": 1, "nombre": "Ana", "correo": "ana@correo.com" }` + cabecera `Set-Cookie: token=…; HttpOnly; SameSite=Strict` (y `Secure` en producción)
- Errores: 400, 401 (mensaje genérico igual para correo o contraseña incorrectos), 429

### POST /api/auth/logout — Cerrar sesión (RF-07)
- Rol: Usuario registrado
- Cuerpo: —
- Respuesta 204 (borra la cookie)
- Errores: 401

### GET /api/auth/me — Usuario actual (RF-08)
- Rol: Usuario registrado
- Respuesta 200: `{ "id": 1, "nombre": "Ana", "correo": "ana@correo.com" }`
- Errores: 401

---

## Tareas

### GET /api/tareas — Listar tareas (RF-11, RF-12, RF-18)
- Rol: Usuario registrado
- Parámetros de consulta:

| Parámetro | Valores | Obligatorio |
|---|---|---|
| estado | `pendiente`, `completada` | No (sin él, se devuelven todas) |

- Respuesta 200: `[ tarea, … ]`, con las pendientes primero y luego ordenadas por fecha límite
- Errores: 400 (valor de `estado` no válido), 401

### GET /api/tareas/:id — Ver detalle (RF-13, RF-17)
- Rol: Usuario registrado
- Respuesta 200: `tarea`
- Errores: 401, 404

### POST /api/tareas — Crear tarea (RF-10, RF-20 a RF-24)
- Rol: Usuario registrado
- Cuerpo:

| Campo | Tipo | Obligatorio | Límites |
|---|---|---|---|
| titulo | texto | Sí | 1 a 150 caracteres |
| descripcion | texto | No | Máx. 1000 caracteres |
| prioridad | texto | No | `baja`, `media`, `alta` (por defecto `media`) |
| fecha_limite | texto | No | `AAAA-MM-DD`, fecha real |

- Respuesta 201: `tarea` (creada como pendiente)
- Errores: 400, 401

### PUT /api/tareas/:id — Editar tarea (RF-14, RF-17, RF-20 a RF-24)
- Rol: Usuario registrado
- Cuerpo: igual que POST
- Respuesta 200: `tarea` actualizada
- Errores: 400, 401, 404

### PATCH /api/tareas/:id/estado — Completar o reabrir (RF-15, RF-17)
- Rol: Usuario registrado
- Cuerpo:

| Campo | Tipo | Obligatorio | Límites |
|---|---|---|---|
| completada | booleano | Sí | `true` o `false` |

- Respuesta 200: `tarea`
- Errores: 400, 401, 404

### DELETE /api/tareas/:id — Eliminar tarea (RF-16, RF-17)
- Rol: Usuario registrado
- Respuesta 204
- Errores: 401, 404
- Nota: borrado físico, pendiente de PA-01 (eliminación lógica)

---

## Operación

### GET /api/salud — Estado del servicio
- Rol: cualquiera
- Respuesta 200: `{ "estado": "ok", "bd": "ok" }`
- Errores: 503 si la base de datos no responde

---

## Preguntas abiertas

| ID | Pregunta | Afecta |
|---|---|---|
| PA-02 | Prefijo `/api/v1` y envoltorio `{ ok, mensaje, datos }` del estándar, o el formato actual (ver `03-sdd.md` §15) | Todo el documento |
| PA-12 | **Longitud máxima de la contraseña.** `bcrypt` solo usa los primeros 72 bytes: dos contraseñas que coinciden en esos 72 bytes valen igual. ¿Se limita a 72 caracteres (propuesta) o se acepta así? | RF-03, POST `/registro` |
