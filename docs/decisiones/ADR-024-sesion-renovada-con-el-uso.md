# ADR-024: La sesión se renueva con el uso, con un tope de 12 horas

- Fecha: 2026-12-29   - Estado: Aceptada
- Relacionada con: ADR-004 (JWT en cookie `HttpOnly`), ADR-014 (token CSRF), ADR-019 (el reloj del pomodoro es el del servidor), ADR-022 (cuentas demo), RNF-26

## Contexto
**Error real (2026-12-29).** La sesión vencía a las 2 h fijas del inicio de sesión (`JWT_EXPIRES_IN=2h`), se usara o no la app. Un ciclo de pomodoros de fábrica dura 130 min (4 × 25 de trabajo + 3 × 5 de descanso + 15 de descanso largo), y un pomodoro puede configurarse hasta 120 min (RF-50). Durante un pomodoro o un descanso la persona no toca nada, así que la app no habla con el servidor. A Eduar lo sacó de la app en pleno descanso largo.

La sesión debe cerrarse cuando nadie la usa (computador compartido, RNF-19), no mientras alguien trabaja con el pomodoro.

## Decisión
**Pedido por Eduar el 2026-12-29.**
1. **Vence tras 2 h sin uso** (`JWT_EXPIRES_IN`), **y como máximo 12 h después del inicio de sesión** (`SESION_MAXIMA`, nueva, por defecto `12h`; menor que `JWT_EXPIRES_IN` no arranca).
2. **La hora del inicio va dentro del JWT** (`ini`, segundos desde 1970), firmada como todo el token: nadie puede correrla. **Sin migración**: la base no guarda sesiones. Un token de antes de este cambio no trae `ini`; se usa su `iat` (para esos tokens, la hora del inicio).
3. **Cada petición con sesión la renueva** (`autenticar` → `renovarSesion()`): firma un token nuevo con el mismo `ini` y `exp = min(ahora + 2 h, ini + 12 h)`, y la cookie con el `Max-Age` que le queda. Como mucho **una vez por minuto** (no se firma un token en cada petición) y nunca después del tope.
4. **La cookie `csrf_token` se renueva con el mismo valor** y la nueva duración, porque las otras pestañas lo siguen usando. Si falta o no es de este usuario, se entrega uno nuevo, una sola vez por respuesta (también en `/auth/me`).
5. **Mientras corre un pomodoro o un descanso, la página la renueva sola**: el reloj del pomodoro (que late también en segundo plano, por el Web Worker) pide `GET /auth/me` si lleva 10 minutos sin una respuesta del servidor (`utilidades/sesion-viva.js`). Así un pomodoro de 120 min nunca vence en medio.
6. **La demo nunca se renueva**: vence con su cuenta (ADR-022). Su token no lleva `ini`, el servidor no la renueva (`es_demo = 1`) y la página tampoco lo pide.
7. **Si aun así vence** (pestaña cerrada, o el tope de 12 h), **al volver a entrar se regresa a la misma pantalla**: la lista con su búsqueda, filtros, orden y página, que viven en la URL (RF-36). Se guarda en `sessionStorage` junto con el uuid del usuario (`utilidades/volver.js`): si entra otra persona en esa pestaña, va al inicio. «Cerrar sesión» la olvida. El pomodoro sigue en su tiempo porque vive en el servidor (RN-09) y el descanso, en `localStorage` por usuario (RN-10); vencer la sesión no borra ninguno de los dos.
8. Al vencer por el tope, el 401 dice «Tu sesión llegó a su tiempo máximo. Inicia sesión de nuevo.» y `log_accesos` lo anota con el detalle «tiempo máximo».

## Alternativas descartadas
- **Subir `JWT_EXPIRES_IN` a 4 h o más:** tapa el síntoma, pero una sesión olvidada en un computador compartido queda abierta más tiempo, y un pomodoro largo seguido de un descanso podría pasarse igual.
- **Guardar las sesiones en la base** (tabla con último uso): permite cerrarlas desde el servidor, pero es una migración y una consulta más por petición. El JWT con `ini` basta para el tope.
- **Un token de refresco aparte** (`refresh_token`): más piezas (otra cookie, otra ruta, rotación) para una app de una persona; la renovación deslizante cubre el caso.
- **Que la página renueve siempre, haya o no pomodoro:** la sesión no vencería nunca con la pestaña abierta, y «2 h sin uso» dejaría de cumplirse.
- **Renovar en cada petición:** firmar y mandar un token en cada respuesta sin necesidad. Una vez por minuto es imperceptible frente a 2 h.

## Consecuencias
- Una variable más (`SESION_MAXIMA`), opcional gracias al valor por defecto.
- Las respuestas llevan a veces dos `Set-Cookie` más (como mucho una vez por minuto).
- Con un pomodoro o un descanso en marcha, la sesión dura lo que dure ese trabajo más 2 h, sin pasar de 12 h desde el inicio. Un pomodoro empezado a las 11 h de sesión puede quedar cortado por el tope: al volver a entrar sigue en su tiempo.
- Cerrar sesión desde el servidor (por ejemplo, al desactivar la cuenta) sigue funcionando: `autenticar` revisa la cuenta en cada petición.
- Las pruebas usan un reloj simulado (`mock.timers` con `Date`): `tests/sesion-renovada.test.js` y `tests/frontend-volver.test.js`.
