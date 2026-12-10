# ADR-003: Frontend con HTML + CSS + Alpine.js + Fetch

- Fecha: 2026-12-05   - Estado: Aceptada
- Antes: D-03 en `03-sdd.md`

## Contexto
La interfaz debe consumir la API JSON y actualizarse sin recargar la página, sin herramientas de compilación.

## Decisión
HTML + CSS con design tokens + Alpine.js 3 + `fetch` con async/await.

## Alternativas descartadas
- **JavaScript puro:** obliga a manipular el DOM a mano; mucho código repetido.
- **React / Vue:** requieren compilación y una curva extra que no es el objetivo del proyecto.

## Consecuencias
- Alpine reduce el código del DOM sin compilación y ya es una herramienta conocida.
- Se sigue practicando Fetch y async/await.
- Hay que resolver la compatibilidad con la CSP de `helmet` (`03-sdd.md` §6.1, ADR-009).

## Documentos actualizados
`01-ambito.md` §4, `02-srs.md` §1.2, `03-sdd.md` §1 y §2.4.
