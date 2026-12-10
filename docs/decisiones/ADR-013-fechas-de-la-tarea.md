# ADR-013: Fecha de inicio obligatoria, fecha fin estimada y fecha real de cierre

- Fecha: 2026-12-09   - Estado: Aceptada (decisión de Eduar, PA-11)

## Contexto
El SRS 1.3 tenía una sola fecha opcional, `fecha_limite`, y dejaba abiertas dos preguntas (PA-11): dónde ordenar las tareas sin fecha y cuándo una tarea está vencida. Eduar definió: *"Todas deben llevar fecha de inicio; la fecha de fin se pone como aproximada, pero el cierre o fin real es el final de la tarea."*

## Decisión

| Campo | Tipo | Regla |
|---|---|---|
| `fecha_inicio` | Fecha (`AAAA-MM-DD`) | **Obligatoria.** Si no se envía al crear, se usa la fecha de hoy en Colombia. No se puede dejar vacía al editar |
| `fecha_fin_estimada` | Fecha o `null` | **Opcional.** Es aproximada. No puede ser anterior a `fecha_inicio`. Reemplaza a `fecha_limite` |
| `completada_en` | Fecha y hora o `null` | **La pone el servidor**: se llena al marcar la tarea como completada (cierre real) y se borra si se reabre. El cliente no puede enviarla |
| `vencida` | Booleano (calculado, no se guarda) | `true` si la tarea está pendiente y la fecha fin estimada ya pasó (RN-05). Lo calcula el servidor en hora de Colombia |

**Orden de la lista (RF-18):** pendientes primero; luego por `fecha_fin_estimada` ascendente (las que no tienen van al final de su grupo); luego por `fecha_inicio`; luego las más antiguas.

## Alternativas descartadas
- **Fin estimada obligatoria:** obliga a inventar una fecha cuando no se sabe.
- **No guardar la fecha de cierre:** se pierde el dato de cuándo terminó realmente la tarea, que sirve para comparar lo estimado con lo real.

## Consecuencias
- La API calcula `vencida` en un solo lugar, para que el frontend no repita la regla ni dependa de la hora del celular.
- El formulario (P-05) pasa de 4 a 5 campos (sigue sin necesitar pasos) y viene con la fecha de inicio = hoy. La tarjeta (P-03) muestra el inicio y la fin estimada. Hay que ajustar los mockups aprobados.
- Base de datos: `fecha_inicio DATE NOT NULL`, `fecha_fin_estimada DATE NULL`, `completada_en DATETIME NULL`, y un CHECK `fecha_fin_estimada >= fecha_inicio`.
- El mismo patrón (inicio, fin estimada, cierre real) se usa para las iteraciones en `iteraciones.md`.

## Documentos actualizados
`02-srs.md` (RF-10, RF-14, RF-15, RF-18, RF-23, RN-05, RN-06), `03-sdd.md` §4 y §5, `api.md`, `04-guia-diseno.md`, `01-ambito.md`, `src/validators/tarea.validator.js`, `src/routes/tareas.routes.js`.
