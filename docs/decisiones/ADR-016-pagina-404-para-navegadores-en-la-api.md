# ADR-016: Página 404 para personas en rutas de la API que no existen

- Fecha: 2026-12-17   - Estado: Aceptada
- Excepción a: estándar de APIs de Shonna Tech (la API responde siempre en JSON) y ADR-011

## Contexto
Al probar las páginas de error (P-08), Eduar abrió `http://localhost:3000/api/v1/nada` en el navegador y vio el JSON `{"ok":false,"mensaje":"La ruta solicitada no existe."}`. Esperaba la página 404 de Tareas, con su nombre, colores y un botón para volver.

La API es para programas (`fetch` de la app, curl, una app móvil futura), que necesitan JSON. Pero una persona también puede llegar a una dirección `/api/...` mal escrita.

## Decisión
**Decidido por Eduar el 2026-12-17.** Cuando una ruta de la API **no existe**, la respuesta depende de la cabecera `Accept` (negociación de contenido):

| Quién pregunta | `Accept` que envía | Respuesta |
|---|---|---|
| El navegador, al abrir una dirección | `text/html,…,*/*;q=0.8` | Página `public/errores/404.html`, estado 404 |
| `api.js` de la app | `application/json` | JSON `{ ok:false, mensaje }`, estado 404 |
| curl, Thunder Client, otros programas | `*/*` | JSON (con `*/*` gana el primero de la lista: `json`) |

Se hace en `src/middlewares/no-encontrado.js` con `req.accepts(["json", "html"])`, y se envía `Vary: Accept` para que ninguna caché mezcle las dos respuestas.

**Alcance:** solo la ruta inexistente (`/api`, `/api/tareas`, `/api/v1/nada`). Todo lo demás sigue siempre en JSON: una tarea que no existe (`/api/v1/tareas/<uuid>` → 404 "No encontramos esa tarea."), 400, 405, 413, 415 y 500.

## Alternativas descartadas
- **JSON siempre** (lo que pide el estándar): más simple y predecible, como `api.github.com`. Se descartó porque Eduar quiere que una persona nunca vea una respuesta técnica.
- **Página HTML para cualquier error de la API pedido por el navegador:** mezclaría la API con la interfaz en todos los controladores, y un 400 o 405 no tiene sentido para una persona.

## Consecuencias
- Para ver el JSON de una ruta inexistente desde el navegador hay que pedirlo con `Accept: application/json` (como hace `api.js`), o usar curl o `docs/api.http`.
- Las pruebas de la etapa 8 cubren las dos respuestas.

## Documentos actualizados
`api.md` 1.4 (§códigos), `03-sdd.md` 1.10 (§8 y tabla de ADR), `CHANGELOG.md`.
