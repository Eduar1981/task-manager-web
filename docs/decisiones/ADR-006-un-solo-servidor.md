# ADR-006: Un solo servidor para la API y el frontend

- Fecha: 2026-12-05   - Estado: Aceptada
- Antes: D-06 en `03-sdd.md`

## Contexto
El frontend (archivos estáticos) y la API pueden servirse desde el mismo proceso o desde servicios separados.

## Decisión
Un solo proceso de Express sirve la API (`/api/*`) y el frontend (`express.static` → `public/`).

## Alternativas descartadas
- **Frontend y backend separados:** dos despliegues, CORS y cookies entre dominios distintos.

## Consecuencias
- Un solo despliegue en Hostinger.
- No hace falta CORS: el frontend y la API comparten el mismo origen.
- La cookie `sameSite: 'strict'` funciona sin configuraciones extra.

## Documentos actualizados
`02-srs.md` §2.1, `03-sdd.md` §2.1.
