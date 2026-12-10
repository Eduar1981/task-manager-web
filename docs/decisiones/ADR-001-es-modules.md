# ADR-001: ES Modules en lugar de CommonJS

- Fecha: 2026-12-05   - Estado: Aceptada (aplicada el 2026-12-09, etapa 1)
- Antes: D-01 en `03-sdd.md`

## Contexto
Node.js admite dos sistemas de módulos: CommonJS (`require` / `module.exports`, el original) y ES Modules (`import` / `export`, el estándar de JavaScript). El proyecto empezó con `"type": "commonjs"` por defecto de `npm init`.

## Decisión
Usar ES Modules: `"type": "module"` en `package.json` e `import` / `export` en todo el código.

## Alternativas descartadas
- **CommonJS:** sigue funcionando, pero es la sintaxis antigua y distinta de la del navegador. Muchos ejemplos nuevos ya usan ES Modules.

## Consecuencias
- La misma sintaxis en el servidor y en el frontend (`public/js/`).
- Las importaciones locales llevan la extensión: `import app from "./app.js"`.
- No existen `__dirname` ni `__filename`; se usa `import.meta.dirname` (Node 20.11+).

## Documentos actualizados
`03-sdd.md` §1, `package.json`, `src/app.js`, `src/server.js`, `CHANGELOG.md`.
