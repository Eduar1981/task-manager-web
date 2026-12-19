# ADR-015: Alpine en versión CSP con una CSP estricta

- Fecha: 2026-12-15   - Estado: Aceptada
- Resuelve: la opción pendiente de `03-sdd.md` §6.1 (anunciada en ADR-009)

## Contexto
`helmet` envía la cabecera `Content-Security-Policy` (CSP), que le dice al navegador de dónde puede cargar y ejecutar código. La versión normal de Alpine evalúa las expresiones de los atributos con `new Function()`, que una CSP sin `'unsafe-eval'` bloquea. Había dos caminos: usar la versión CSP de Alpine (opción A) o debilitar la CSP con `'unsafe-eval'` (opción B).

## Decisión
**Opción A.** Se usa `@alpinejs/csp` 3.17.6, alojada en `public/vendor/alpine-csp.esm.min.js` (módulo ES, sin CDN, ADR-008) y arrancada desde `public/js/main.js`. La CSP queda estricta:

| Directiva | Valor | Para qué |
|---|---|---|
| `default-src`, `script-src`, `style-src`, `font-src`, `connect-src` | `'self'` | Solo archivos y peticiones de nuestro servidor |
| `img-src` | `'self' data:` | Imágenes propias |
| `script-src-attr` | `'none'` | Ningún `onclick="..."` en el HTML |
| `upgrade-insecure-requests` | Solo en producción | En local no hay HTTPS |

Probado con el código real (2026-12-15): la lista funciona en Edge con la CSP activa y la consola no registra bloqueos.

## Alternativas descartadas
- **B. `'unsafe-eval'` en `script-src`:** permitiría escribir cualquier expresión en el HTML, pero si un atacante lograra inyectar texto en la página, el navegador lo ejecutaría. Debilita la principal defensa contra XSS.

## Consecuencias
- En el HTML solo hay referencias a propiedades y métodos del componente (`x-show="hayError"`, `@click="filtrar('true')"`). La lógica va en `js/componentes/` (ya era la regla de ADR-009). La versión 3.17 de Alpine CSP acepta comparaciones y llamadas con argumentos, pero mantenemos la regla por orden.
- Tampoco se permiten estilos en línea (`style="..."`): todo el diseño va en `css/`.
- Alpine se actualiza copiando el archivo nuevo de `@alpinejs/csp` a `public/vendor/` (anotar la versión aquí).

## Parche local (2026-12-19)
Lighthouse marcaba "usa API obsoletas" (buenas prácticas 81): al arrancar, Alpine CSP 3.17.6 —la última versión— recorre todos los objetos globales del navegador y, al leer los de la API *Fenced Frame* (`fence`, `Fence`, `FencedFrameConfig`, `HTMLFencedFrameElement`), Chrome avisa que esa API es obsoleta. Alpine ya se salta otros dos objetos por la misma razón (`styleMedia` y `sharedStorage`).

**Decidido por Eduar:** se agregó `/fence/i.test(e)` a esa lista en `public/vendor/alpine-csp.esm.min.js` (una línea, con un comentario al inicio del archivo). Buenas prácticas sube a 100. **Al actualizar Alpine** hay que revisar si la versión nueva ya los salta; si no, repetir el parche.

## Documentos actualizados
`03-sdd.md` §3, §6.1 y §13; `04-guia-diseno.md` §6.
