# ADR-011: La API sigue el estándar de APIs REST de Shonna Tech

- Fecha: 2026-12-09   - Estado: Aceptada (decisión de Eduar, PA-02)

## Contexto
El SDD 1.2 usaba rutas `/api/...`, respuestas de éxito con el recurso directo y errores `{ "error": { "mensaje", "detalles" } }`. El estándar de APIs de Shonna Tech define otro formato común para todos los proyectos. Todavía no había código de API ni frontend, así que el cambio no tenía costo.

## Decisión
Adoptar el estándar completo. Además del formato, se aplican sus reglas derivadas:

| Tema | Antes (SDD 1.2) | Ahora | Regla del estándar |
|---|---|---|---|
| Prefijo | `/api` | `/api/v1` | §2 |
| Éxito | El recurso directo | `{ ok: true, mensaje?, datos, meta? }` | §3 |
| Error | `{ error: { mensaje, detalles } }` | `{ ok: false, mensaje, errores? }` | §3 |
| Identificador en URL | `id` numérico | `uuid` (la tarea es un dato privado). El `id` interno no se expone | §2, estándar de BD §1.2 |
| Editar | `PUT /tareas/:id` | `PATCH /tareas/{uuid}`, solo los campos enviados | §2 |
| Completar / reabrir | `PATCH /tareas/:id/estado` | El mismo `PATCH /tareas/{uuid}` con `{ "completada": true \| false }`. Se elimina la ruta `/estado` | §2; en el estándar `estado` significa solo activo/inactivo |
| Filtro | `?estado=pendiente\|completada` | `?completada=true\|false` (nombre del campo) | §5, estándar de BD §3 |
| Listas | Sin paginar | `?pagina` y `?por_pagina` (20 por defecto, máximo 100) con `meta` | §5 |
| Parámetros desconocidos | No definido | 400 | §5 |
| Eliminar | 204 | 200 con mensaje | §2 |
| Salud | `{ estado: "ok", bd: "ok" }` | `{ ok: true, datos: { estado: "en_linea", version } }` | §10 |
| Tamaño del cuerpo | No definido | Máximo 1 MB (413) | §7 |
| Fechas con hora | Sin zona | ISO 8601 con `-05:00` | §3 |
| Helper de respuesta | — | `responderExito` / `responderError` en `src/helpers/respuestas.js` | §3 |

## Alternativas descartadas
- **Mantener el formato del SDD** con una excepción: generaría un formato distinto a los demás proyectos de Shonna Tech, sin ningún beneficio.
- **Solo el prefijo `/api/v1`:** a medias; igual habría que registrar la excepción.

## Consecuencias
- El frontend (`public/js/api.js`) siempre lee `ok`, `mensaje`, `datos` y `errores`.
- `mensaje` llega listo para el toast; `errores` llega listo para el help text de cada campo.
- Un `id` consecutivo no se puede adivinar en la URL, pero la regla de propiedad sigue siendo obligatoria (RF-17).
- Pendiente del estándar de APIs §6 (token CSRF con sesión por cookie): se decide en la etapa 7 (PA-13).

## Documentos actualizados
`01-ambito.md`, `02-srs.md` (RF-12, RF-15, RF-19, §7.1), `03-sdd.md` §5, `api.md` 1.1, `docs/api.http`.
