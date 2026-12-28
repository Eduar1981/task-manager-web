# ADR-023: Registro de cuentas cerrado por una variable de entorno

- Fecha: 2026-12-28   - Estado: Aceptada
- Relacionada con: ADR-018 (`env.js` lee y valida las variables), RF-01 a RF-03 (registro), RF-53

## Contexto
La app se va a publicar en Hostinger, en un subdominio de shonnatech.com, como **demo de portafolio**. No es un servicio abierto al público: si cualquiera pudiera crear cuentas, la base se llenaría de cuentas y datos de desconocidos, que Eduar tendría que cuidar (datos personales, contenido ofensivo, espacio).

Quien quiera probar la app usará más adelante una **cuenta temporal de demo** («Probar la demo», sin correo ni contraseña), que es otro cambio con su propia ADR (ADR-022, borrado de las cuentas demo vencidas; se escribe en el paso 4 de esta preparación). Mientras tanto, y también después, el registro normal debe poder cerrarse en producción sin cambiar el código. En local y en las pruebas tiene que seguir abierto.

## Decisión
**Decidido por Eduar el 2026-12-28.**
- Variable `REGISTRO_ABIERTO` (`true` o `false`), leída y validada en `src/config/env.js`, como `MANTENIMIENTO`. Cualquier otro valor detiene el arranque con un mensaje que dice qué corregir.
- **Si la variable falta, el valor depende del entorno:** `false` con `NODE_ENV=production` y `true` en desarrollo y en pruebas. Olvidarla en el panel de Hostinger deja el registro **cerrado**, que es el lado seguro.
- Con el registro cerrado, el middleware `exigir-registro-abierto.js` responde **403** «El registro de cuentas está cerrado en esta versión.» en `POST /api/v1/auth/registro`. Va **antes** del límite de intentos y del validador: no gasta el límite de nadie ni revisa datos que no se usarán.
- Nueva ruta pública `GET /api/v1/configuracion` → `{ registro_abierto }`. La usan `login.html` (oculta «¿No tienes cuenta? Regístrate») y `registro.html` (muestra «Registro cerrado» en lugar del formulario). Solo devuelve opciones públicas; la opción de la demo se agregará aquí.
- La protección es la del servidor. La pantalla solo evita que la persona llene un formulario que va a fallar.
- Las cuentas que ya existen siguen entrando.

## Alternativas descartadas
- **Quitar el registro del código en producción:** obligaría a tener dos versiones de la app y a cambiar código para abrirlo de nuevo.
- **Cerrar solo la pantalla (ocultar el formulario):** no protege nada: `curl` llega igual a la API.
- **Valor por defecto `true` en todos los entornos:** si se olvida la variable en Hostinger, el registro queda abierto sin que nadie lo note.
- **Responder 404 (como si la ruta no existiera):** el 403 dice la verdad (la ruta existe y está cerrada) y lleva un mensaje que la pantalla puede mostrar.

## Consecuencias
- Una variable más en producción, opcional gracias al valor por defecto.
- Para crear una cuenta real en producción hay que poner `REGISTRO_ABIERTO=true`, reiniciar, registrarse y volver a cerrarlo.
- `login.html` y `registro.html` hacen una consulta más al abrir. Mientras llega la respuesta, el enlace y el formulario esperan ocultos para no aparecer y desaparecer; si la consulta falla (sin red), se muestran y el servidor decide.
- El panel lateral de `registro.html` sigue diciendo «Crea tu cuenta y empieza hoy» con el registro cerrado. Se ajusta cuando esa pantalla reciba el botón «Probar la demo».

## Documentos actualizados
`02-srs.md` 1.12 (RF-53), `03-sdd.md` 1.25 (§3, §5, §7, §13, §14), `api.md` 1.11, `api.http`, `04-guia-diseno.md` 1.18, `.env.example`, `README.md`, `CHANGELOG.md`.
