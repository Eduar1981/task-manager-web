# ADR-017: Service Worker para la página "Sin conexión"

- Fecha: 2026-12-17   - Estado: Aceptada
- Cumple: estándar UI/UX de Shonna Tech §6 (página "sin conexión") y guía de diseño P-08

## Contexto
El aviso "Sin conexión" dentro de la app solo sirve si la página ya está abierta cuando se cae el internet. Si el usuario **abre o recarga** Tareas sin internet, el navegador no puede descargar nada y muestra su propia página de error (el dinosaurio de Chrome). Eduar lo probó así y esperaba ver una página propia de Tareas.

Sin red, la única forma de mostrar una página nuestra es que el navegador la tenga guardada de antes. Eso lo hace un **Service Worker**.

## Decisión
**Decidido por Eduar el 2026-12-17.** `public/sw.js`, registrado desde `public/js/main.js`:

- **install:** guarda en Cache Storage (`tareas-sin-conexion-v1`) solo lo necesario para la página sin conexión: `errores/sin-conexion.html`, los dos CSS, el logo y las cuatro fuentes Inter.
- **fetch, "red primero":** las páginas (navegación) y esos archivos se piden siempre al servidor; **solo si la red falla** se responde con la copia. La API, los POST, PATCH y DELETE no pasan por el Service Worker.
- **activate:** borra las copias de versiones anteriores. Al cambiar la lista de archivos se sube `VERSION`.

## Alternativas descartadas
- **Solo el aviso dentro de la app:** no cubre abrir o recargar sin red.
- **"Caché primero" o guardar toda la app para usarla sin internet:** más rápido, pero obliga a manejar versiones viejas de los archivos y a sincronizar tareas creadas sin red. No hace falta en la versión 1.

## Consecuencias
- El Service Worker se instala la primera vez que se abre la app con internet; desde ahí la página sin conexión funciona.
- Solo funciona en `localhost` o con HTTPS (en producción, Hostinger da HTTPS).
- Para depurarlo: DevTools → Application → Service workers ("Update on reload", "Unregister") y Cache storage.
- La CSP no cambia: el Service Worker es un archivo propio (`'self'`).

## Documentos actualizados
`03-sdd.md` 1.10 (§3 y tabla de ADR), `CHANGELOG.md`, `iteraciones.md`.
