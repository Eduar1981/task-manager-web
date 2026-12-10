# ADR-007: Sin HTMX en la versión 1

- Fecha: 2026-12-05   - Estado: Aceptada
- Antes: D-07 en `03-sdd.md`

## Contexto
Se evaluó HTMX como alternativa o complemento de Alpine.js.

## Decisión
No usar HTMX en la versión 1.

## Alternativas descartadas
- **HTMX + plantillas en el servidor (EJS):** HTMX espera que el servidor devuelva HTML. Eso reemplaza la API JSON y quita la práctica de Fetch, que es uno de los objetivos.

## Consecuencias
- La API queda solo en JSON.
- HTMX pasa a la versión 2 como ejercicio comparativo (`01-ambito.md` §5.1).

## Documentos actualizados
`01-ambito.md` §5, `03-sdd.md`.
