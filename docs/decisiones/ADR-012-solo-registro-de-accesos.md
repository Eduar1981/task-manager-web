# ADR-012: Registro de accesos sí, auditoría de cambios no (excepción al estándar)

- Fecha: 2026-12-09   - Estado: Aceptada (decisión de Eduar, PA-04)

## Contexto
El estándar de base de datos de Shonna Tech pide dos tablas: `auditoria` (quién cambió qué dato, con su valor anterior y nuevo) y `log_accesos` (inicios de sesión, salidas, intentos fallidos).

## Decisión
- **Sí `log_accesos`** (etapa 7), con la estructura del estándar §4.1. Eventos que aplican en este proyecto: `login_exitoso`, `login_fallido`, `logout`, `sesion_expirada` y `cuenta_bloqueada` (cuando se supera el límite de intentos). También `acceso_denegado`, cuando el token CSRF falta o no es válido (403, agregado el 2026-12-09 por ADR-014). No aplican `cambio_contrasena` ni `recuperar_contrasena` (fuera de alcance en la versión 1).
- Retención: 12 meses (valor por defecto del estándar). La depuración automática con cron de Hostinger se configura en la etapa 9.
- **No `auditoria`:** es una **excepción** al estándar.

## Motivo de la excepción
Cada usuario solo edita sus propias tareas personales; no hay terceros que modifiquen datos ajenos ni datos de clientes que proteger. Una auditoría campo por campo agregaría una tabla y una transacción en cada cambio, sin aportar al objetivo del proyecto. El registro de accesos sí aporta: detecta ataques de fuerza bruta y se aprende el patrón.

## Alternativas descartadas
- **Ambas tablas:** cumple el estándar completo, pero con más trabajo en las etapas 6 y 7 y sin beneficio real aquí.
- **Ninguna:** se perdería la detección de intentos fallidos.

## Consecuencias
- Nuevo RNF-19 en el SRS.
- Si la versión 2 agrega tareas compartidas (varios usuarios editan lo mismo), se revisa esta excepción y se agrega `auditoria`.

## Documentos actualizados
`02-srs.md` (RNF-19, PA-04), `03-sdd.md` §4.
