# ADR-014: Token CSRF además de la cookie SameSite=Strict

- Fecha: 2026-12-09   - Estado: Aceptada (decisión de Eduar, PA-13). Se implementa en la etapa 7

## Contexto
La sesión va en una cookie (`HttpOnly`, `SameSite=Strict`, ADR-004). `SameSite=Strict` impide que **otro sitio** use esa cookie. Pero para el navegador, todos los subdominios del mismo dominio son el **mismo sitio**: si la app vive en `tareas.shonnatech.com`, una página en cualquier otro `*.shonnatech.com` (otra app, un proyecto de prueba, un subdominio comprometido) podría enviar peticiones con la cookie. El estándar de APIs §6 pide un token CSRF cuando la sesión va en una cookie.

## Decisión
Patrón **double-submit con token firmado**:
1. Al iniciar sesión, el servidor genera un token aleatorio, lo firma con un secreto del `.env` (`CSRF_SECRET`) y lo envía en una cookie legible por JavaScript (`csrf_token`, `SameSite=Strict`, `Secure` en producción, **sin** `HttpOnly`).
2. `public/js/api.js` lee esa cookie y la envía en la cabecera `X-CSRF-Token` en cada `POST`, `PATCH` y `DELETE`.
3. El middleware `verificarCsrf` compara la cabecera con la cookie y valida la firma. Si falta o no coincide, responde **403** ("Tu sesión no es válida. Recarga la página.") y registra `acceso_denegado` en `log_accesos`.
4. `GET` nunca modifica datos, así que no lleva token.

## Alternativas descartadas
- **Solo `SameSite=Strict`:** menos código, pero deja abierto el riesgo de los subdominios hermanos y se sale del estándar.
- **Token guardado en la sesión del servidor:** requiere sesiones en el servidor; la app usa JWT sin estado.

## Consecuencias
- Nueva variable `CSRF_SECRET` en `.env.example` (etapa 7).
- Aparece un caso de **403** en la API (antes no había ninguno). La página 403 de P-08 sí tiene uso (resuelve PA-09).
- Nuevo evento `acceso_denegado` en `log_accesos` (ajusta ADR-012).
- Nuevo RNF-20 en el SRS.

## Documentos actualizados
`02-srs.md` (RNF-20, PA-13), `03-sdd.md` §6, `api.md`, ADR-012.

## Implementación (2026-12-19, etapa 7)
- `helpers/sesion.js`: el token es `<aleatorio>.<firma>` con firma = HMAC-SHA256 de `uuid del usuario + aleatorio` y `CSRF_SECRET`. Al atarlo al usuario, el token de otra cuenta no sirve aunque se copie.
- `middlewares/verificar-csrf.js`, después de `autenticar` en las rutas de tareas y en el logout. Revisa, en este orden: que exista la cabecera, que exista la cookie, que sean iguales (en tiempo constante) y que la firma sea de ese usuario.
- `GET /auth/me` entrega un token nuevo si falta o no es de la sesión, para que una sesión válida nunca quede sin poder guardar.
- Verificado con 18 casos: sin cabecera, sin cookie, distintos, inventados, de otra cuenta, PATCH y DELETE sin token, logout sin token (la sesión sigue viva) y el registro `acceso_denegado` con el motivo.
