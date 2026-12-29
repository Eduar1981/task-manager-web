# ADR-025: Modo mantenimiento por variable de entorno, no por archivo bandera

- Fecha: 2026-12-29   - Estado: Aceptada
- Relacionada con: ADR-018 (`env.js` lee y valida las variables), ADR-026 (despliegue desde la rama `produccion`), estándar de despliegue de Shonna Tech §5.1, `docs/despliegue-hostinger.md` §4.2

## Contexto
El estándar de despliegue de Shonna Tech (§5.1) pide un **archivo bandera**:
- subir `mantenimiento.json` a la raíz bloquea el sistema (503) y borrarlo lo abre;
- lo que lo activa es que el archivo exista, y se revisa en cada petición, sin reiniciar;
- con una clave en `/mantenimiento-acceso`, el responsable entra a probar mientras los demás ven el aviso.

Este proyecto lo hizo distinto en la etapa 9 (2026-12-21): la variable `MANTENIMIENTO=true`, leída por `src/config/env.js` al arrancar, y el middleware `mantenimiento.js`, que responde 503 a todo salvo `/css`, `/img` y `/fonts`. Esto no se había registrado como excepción. Salió en la revisión final antes de la 1.0.0.

En producción la app es una **Web App Node.js de Hostinger desplegada desde GitHub** (ADR-026), no un sitio PHP en `public_html`.

## Decisión
**Decidido por Eduar el 2026-12-29:** se queda la variable.

- `MANTENIMIENTO` (`true` o `false`) se cambia en las variables de la Web App en hPanel y se reinicia la app.
- `env.js` la valida como las demás: un valor distinto de `true` o `false` detiene el arranque y dice qué corregir. Si falta, vale `false`.
- El orden de uso es el de `despliegue-hostinger.md` §4.2: respaldo → mantenimiento → migración → código nuevo todavía en mantenimiento → abrir → verificar.
- Con `MANTENIMIENTO=true` tampoco corre la limpieza de las demos (desde la 1.0.0), para que nada toque la base durante una migración.

**Por qué la variable y no el archivo:**
- **El archivo no sobrevive al paso 4 del orden corregido.** Una Web App que se despliega desde GitHub reemplaza su carpeta con lo que hay en el repositorio. Un `mantenimiento.json` subido a mano (y que no está en Git) desaparecería al desplegar el código nuevo, y la app se abriría en medio de la actualización **(confirmar en hPanel cómo trata los archivos que no vienen del repositorio)**. La variable vive en el panel y no la toca el despliegue.
- **No depende de poder subir archivos a la carpeta de la app.** En una Web App de Node no está garantizado el acceso por el Administrador de archivos ni por SSH a esa carpeta.
- **Una sola fuente de configuración.** `env.js` es el único lugar que lee `process.env` (regla del proyecto); el archivo sería una segunda forma de configurar la app, leída en cada petición.
- Ya está hecho, probado (`mantenimiento.test.js`) y documentado.

## Alternativas descartadas
- **Archivo bandera como pide el estándar (§5.1):** por lo de arriba, sobre todo porque el despliegue lo borraría.
- **Archivo bandera fuera de la carpeta de la app** (por ejemplo, en el directorio de la cuenta): necesitaría una ruta absoluta del servidor en otra variable y acceso para crear el archivo. Es más complejo que la variable y no se sabe si Hostinger lo permite.
- **Variable y archivo a la vez:** dos formas de hacer lo mismo, y más pruebas para algo que se usa pocas veces.

## Consecuencias
- **Cambiar el modo exige reiniciar la app**: unos segundos sin servicio, que la página 503 cubre. El cierre ordenado (SIGTERM, desde la 1.0.0) termina las peticiones en curso antes de reiniciar.
- **Nadie puede entrar a probar durante el mantenimiento**, tampoco Eduar: no hay `/mantenimiento-acceso` con clave y `/api/v1/salud` también responde 503. Por eso el paso 4 del orden corregido se comprueba en el log de la Web App («Servidor funcionando», «MODO MANTENIMIENTO ACTIVO», «Base de datos conectada»), y la prueba completa se hace al abrir.
- Lo que el estándar §5.1 pide y esta versión no tiene:
  - el acceso con clave;
  - la cabecera `X-Robots-Tag: noindex` en el 503. Ya lleva `Retry-After: 600` y `Cache-Control: no-store`.

  Si se necesitan, se agregan con su propio cambio.
- Si algún día la app pasa a un VPS o a un despliegue que no borre archivos, esta decisión se revisa.

## Documentos actualizados
`03-sdd.md` 1.35 (§12.2, §13), `despliegue-hostinger.md`, `CHANGELOG.md`.
