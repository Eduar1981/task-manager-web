# ADR-004: JWT en cookie httpOnly

- Fecha: 2026-12-05   - Estado: Aceptada
- Antes: D-04 en `03-sdd.md`

## Contexto
Después del login, el navegador debe enviar una credencial en cada petición. Hay que decidir dónde guardarla.

## Decisión
Guardar el JWT en una cookie `httpOnly`, `sameSite: 'strict'` y `secure` en producción.

## Alternativas descartadas
- **JWT en `localStorage`:** cualquier script que logre ejecutarse en la página (XSS) puede leerlo y robar la sesión.

## Consecuencias
- JavaScript no puede leer el token; el navegador lo envía solo.
- `sameSite: 'strict'` protege contra CSRF.
- La duración de la cookie debe coincidir con la del token (`03-sdd.md` §7). *Desde ADR-024 (2026-12-29)* el token se renueva con el uso: la cookie dura lo que le queda al token renovado.
- En producción hace falta `trust proxy` para que Express reconozca HTTPS detrás del proxy (`03-sdd.md` §6).

## Documentos actualizados
`02-srs.md` RF-06, RNF-04; `03-sdd.md` §6 y §7.
