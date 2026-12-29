# ADR-010: Eliminación lógica de tareas, sin restaurar en la versión 1

- Fecha: 2026-12-09   - Estado: Aceptada (decisión de Eduar, PA-01)

## Contexto
El SRS 1.2 definía borrado físico (RF-16: `DELETE` real). El estándar de base de datos de Shonna Tech §3 exige que los registros no se borren nunca: "eliminar" cambia la columna `estado` a `inactivo`. También pide definir quién puede restaurar y qué pasa con los registros hijos.

## Decisión
- Las tareas tienen la columna `estado` (`activo` / `inactivo`).
- `DELETE /api/v1/tareas/{uuid}` cambia `estado` a `inactivo` y responde 200. Nunca se ejecuta `DELETE` en SQL desde la aplicación.
- Toda consulta visible para el usuario filtra `estado = 'activo'`: lista, detalle, conteos y paginación. Una tarea inactiva responde 404, igual que una inexistente o ajena.
- **Restaurar:** nadie puede hacerlo desde la aplicación en la versión 1. Queda para la versión 2 (papelera).
- **Registros hijos:** las tareas no tienen hijos. Los usuarios no se inactivan en la versión 1, así que la llave foránea pasa a `ON DELETE RESTRICT`.

## Alternativas descartadas
- **Lógica con restaurar desde la interfaz:** necesita una ruta y una vista "Eliminadas" adicionales. Se aplaza.
- **Borrado físico con una excepción ADR:** se pierde el historial y se sale del estándar sin necesidad.

## Consecuencias
- Para el usuario, la acción sigue siendo definitiva: el texto de confirmación de la guía ("Esta acción no se puede deshacer") sigue siendo cierto.
- Las tareas inactivas siguen ocupando espacio en la base de datos.
- La versión 2 puede agregar la papelera sin migrar datos.

## Documentos actualizados
`02-srs.md` (RF-16, RN-04, PA-01), `03-sdd.md` §4 y §5, `api.md`, `src/routes/tareas.routes.js`.

## Excepción posterior
**ADR-022 (2026-12-29):** las cuentas demo vencidas se borran de verdad, con sus tareas y sus pomodoros. Es la única excepción. Las tareas de las cuentas reales se siguen eliminando con `estado`.
