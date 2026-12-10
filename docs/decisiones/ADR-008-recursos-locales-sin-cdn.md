# ADR-008: Alpine, fuentes e iconos locales (sin CDN)

- Fecha: 2026-12-05   - Estado: Aceptada
- Antes: D-08 en `03-sdd.md`

## Contexto
Las librerías, las fuentes y los iconos pueden cargarse desde un CDN o alojarse en el proyecto.

## Decisión
Alojarlos todos en `public/` (`vendor/`, `fonts/`, `icons/`).

## Alternativas descartadas
- **CDN (jsDelivr, Google Fonts):** obliga a abrir la CSP a otros dominios, no funciona sin internet y depende de terceros.

## Consecuencias
- La CSP puede quedarse en `'self'`.
- La app funciona sin internet en local y con señal débil (RNF-18).
- Cumple la regla "cero CDN" del estándar UI/UX de Shonna Tech.
- Al actualizar una librería hay que reemplazar el archivo a mano.

## Documentos actualizados
`02-srs.md` RNF-18 (agregado el 2026-12-09), `03-sdd.md` §6, `04-guia-diseno.md` §3.1.
