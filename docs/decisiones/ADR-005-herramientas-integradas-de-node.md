# ADR-005: node --watch y node:test en lugar de nodemon y Jest

- Fecha: 2026-12-05   - Estado: Aceptada
- Antes: D-05 en `03-sdd.md`

## Contexto
En desarrollo hay que reiniciar el servidor al guardar cambios, y el proyecto necesita pruebas automáticas.

## Decisión
Usar las herramientas que ya trae Node: `node --watch` para el reinicio y `node:test` (más `supertest`) para las pruebas.

## Alternativas descartadas
- **nodemon y Jest:** funcionan bien, pero agregan dependencias que Node ya cubre.

## Consecuencias
- Menos dependencias que instalar y mantener.
- **Precisión (2026-12-09):** el script es `node --test` sin argumentos. `node --test tests/` falla en Node 21 o superior porque los argumentos se interpretan como patrones de archivo, no como carpetas.

## Documentos actualizados
`03-sdd.md` §1, §9 y §10; `package.json`.
