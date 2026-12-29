# ADR-026: Despliegue desde la rama `produccion`, no desde `main`

- Fecha: 2026-12-29   - Estado: Aceptada
- Relacionada con: ADR-025 (mantenimiento por variable), estándar de despliegue de Shonna Tech §1, `docs/despliegue-hostinger.md` §1 y §4

## Contexto
El estándar de despliegue (§1) dice: «Solo se despliega desde la rama `main`, con todo confirmado en Git y una etiqueta de versión».

Aquí `main` es la **rama de trabajo**: recibe un commit por cada paso aprobado y a veces se sube a GitHub antes de que la versión esté lista. La Web App de Hostinger se conecta a **una rama** del repositorio y puede desplegar sola cada vez que esa rama recibe un push **(confirmar en hPanel)**. Si esa rama fuera `main`, cualquier push de trabajo llegaría a producción sin respaldo, sin migración y sin el orden del mantenimiento.

Eduar lo decidió el 2026-12-28 al retomar la iteración 9, pero no se había registrado como excepción al estándar. Salió en la revisión final antes de la 1.0.0.

## Decisión
**Decidido por Eduar el 2026-12-28 y registrado el 2026-12-29.**
- La Web App de Hostinger se conecta a la rama **`produccion`**.
- **`produccion` solo recibe versiones etiquetadas de `main`, y solo avanzando** (`git merge --ff-only vX.Y.Z`). Nunca recibe commits propios ni se edita: todo lo que tiene ya está en `main`. Así se cumple lo que busca el estándar: se despliega exactamente una etiqueta probada.
- La etiqueta se crea en `main` (`git tag vX.Y.Z`), después de las pruebas y del CHANGELOG, y se sube con `git push --tags`.
- **Volver atrás:** `produccion` se lleva a la etiqueta anterior (`git reset --hard vX.Y.Z` y `git push --force-with-lease`) y se despliega. Es el único caso en que esa rama retrocede, y siempre a una etiqueta. El paso a paso está en `despliegue-hostinger.md` §4.3.
- La rama se crea al preparar la primera subida, no antes.

## Alternativas descartadas
- **Desplegar desde `main`, como pide el estándar:** obliga a no subir nunca trabajo a medias a GitHub, o a apagar el despliegue automático y recordar cuándo encenderlo. Un descuido publica algo sin probar.
- **Desplegar una etiqueta directamente:** sería lo ideal, pero la Web App se conecta a una rama, no a una etiqueta **(confirmar en hPanel)**.
- **Subir un comprimido a mano:** se pierde la relación exacta con Git y se pueden colar archivos que no deben ir (`.env`, `node_modules/`).

## Consecuencias
- Un paso más por versión: llevar la etiqueta a `produccion` y hacer push. Ese push **es** el despliegue si Hostinger despliega solo, así que va en el paso 4 del orden de `despliegue-hostinger.md` §4.2, nunca antes.
- `git log produccion` muestra exactamente qué versiones estuvieron en producción, y `despliegues.md` lo anota.
- El `--force-with-lease` de la vuelta atrás reescribe `produccion`. Como esa rama solo contiene etiquetas que siguen existiendo en `main`, no se pierde ningún commit.
- Si el proyecto deja de desplegar desde GitHub, esta decisión se revisa.

## Documentos actualizados
`03-sdd.md` 1.35 (§12.2, §13), `despliegue-hostinger.md`, `CHANGELOG.md`.
