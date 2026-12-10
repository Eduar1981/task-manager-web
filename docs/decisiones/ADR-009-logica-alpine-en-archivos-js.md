# ADR-009: Lógica de Alpine en archivos .js con Alpine.data()

- Fecha: 2026-12-05   - Estado: Aceptada
- Antes: D-09 en `03-sdd.md`

## Contexto
Alpine permite escribir lógica directamente en los atributos del HTML (`x-data="{...}"`, `@click="..."`). La versión CSP de Alpine no evalúa expresiones arbitrarias.

## Decisión
La lógica va en archivos `.js` registrados con `Alpine.data()`. En el HTML solo se referencian propiedades y métodos.

## Alternativas descartadas
- **Expresiones largas en los atributos HTML:** desordenan el código y son incompatibles con la versión CSP de Alpine.

## Consecuencias
- Código más ordenado y reutilizable.
- Deja abierta la opción A de `03-sdd.md` §6.1 (Alpine CSP con una CSP estricta). Esa decisión final se toma en la etapa 5B y tendrá su propio ADR.

## Documentos actualizados
`03-sdd.md` §2.4 y §6.1.
