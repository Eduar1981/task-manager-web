# ADR-021: Duraciones del pomodoro configurables por tarea y por usuario

- Fecha: 2026-12-24   - Estado: **Aceptada** (2026-12-24, Eduar: columnas en `tareas` y `usuarios`, PA-15 opción A, «Restablecer valores» según §7 y CHECK con `IS NOT NULL`)
- Relacionada con: ADR-019 (el tiempo lo lleva el servidor), ADR-010 (eliminación lógica)
- Requisitos: RF-40, RF-43, RF-44, RF-48 a RF-51, RN-09, RN-12, RN-13

## Contexto
Hasta la versión 1.7 del SRS, las duraciones eran fijas: 25 min de trabajo, 5 de descanso y 15 de descanso largo cada 4 pomodoros. Eduar pidió (2026-12-24):
1. El botón de la lista pasa a llamarse «Tomar tiempo» y abre un modal con las cuatro cifras, que se pueden cambiar. Límites: trabajo de 1 a 120 min, descansos de 1 a 60 min y ciclo de 2 a 10 pomodoros.
2. Si cambia un valor, elige guardarlo en «Solo esta tarea» (por defecto) o en «Todas mis tareas». También hay un botón «Restablecer valores».
3. Prioridad: lo de la tarea, después lo general del usuario y por último los valores de fábrica.
4. Los cambios no afectan el pomodoro en curso ni las sesiones guardadas. El servidor decide la duración con la configuración válida.
5. Sin inicio automático en esta versión.

Ya existía una base para esto: cada sesión guarda `duracion_planeada_segundos`, y el cierre de vencidos (RN-09) y el de «terminar» (RF-44) usan esa columna, no el número 1500.

## Opciones para guardar la configuración

| Opción | Cómo | A favor | En contra |
|---|---|---|---|
| **A. Columnas en `tareas` y `usuarios`** (elegida) | 4 columnas `pomodoro_*` que admiten NULL en cada tabla. NULL = «no tengo valores propios, uso los del nivel siguiente» | Una sola consulta con `COALESCE(tarea, usuario, fábrica)`. Sin tabla nueva, sin índice único con NULL y sin borrar filas: «dejar de tener valores propios» es poner NULL. Las reglas (rangos y «las 4 o ninguna») quedan en un CHECK por tabla | `tareas` y `usuarios` ganan 4 columnas del módulo POMO |
| B. Tabla `configuraciones_pomodoro` | Una fila por usuario con `tarea_id` NULL para la general, más una por cada tarea con valores propios | Todo el pomodoro en sus propias tablas | Para «una general por usuario» hace falta una columna generada `IFNULL(tarea_id, 0)` con `UNIQUE`. Quitar los valores propios obliga a inactivar la fila (el estándar no deja hacer `DELETE`) y a reactivarla después con `ON DUPLICATE KEY UPDATE`. Es otra unión en cada inicio |

## Decisión
1. **Opción A.** Cuatro columnas `TINYINT UNSIGNED NULL` en `tareas` y en `usuarios`:
   - `pomodoro_trabajo_minutos`
   - `pomodoro_descanso_minutos`
   - `pomodoro_descanso_largo_minutos`
   - `pomodoro_ciclo`

   Un CHECK en cada tabla exige que estén **las cuatro o ninguna**, y que cada una esté dentro de sus límites. **Ojo (corrección de Eduar):** un CHECK solo rechaza cuando la condición da *falso*; si da *NULL* (desconocido), lo acepta. `pomodoro_ciclo BETWEEN 2 AND 10` con `pomodoro_ciclo` en NULL da NULL, y «falso OR NULL» también da NULL. Así, sin más, una fila con tres valores y uno vacío **pasaría**. Por eso la segunda rama exige `IS NOT NULL` en las cuatro, además de los rangos: con una sola vacía, `IS NOT NULL` da falso, «falso AND …» da falso y la fila se rechaza. La prueba de la base lo comprueba con cada columna vacía por separado.
2. **Valores de fábrica en un solo lugar del código** (`src/config/pomodoro.js`: 25, 5, 15 y 4, con sus límites), que usan el validador, el modelo y la respuesta del modal. No se escriben en la base: una tarea y un usuario sin valores propios tienen NULL.
3. **Prioridad (RN-13):** `COALESCE(t.pomodoro_*, u.pomodoro_*, fábrica)`, calculada **por el servidor al iniciar**, dentro del mismo `INSERT … SELECT` que crea la sesión. Como las columnas son «las 4 o ninguna», el resultado nunca mezcla valores de dos niveles.
4. **La sesión guarda una copia («instantánea»)** de lo que se usó: `duracion_planeada_segundos` (ya existe), y además `descanso_planeado_segundos`, `descanso_largo_planeado_segundos` y `pomodoros_por_ciclo`. Cambiar la configuración después no toca el pomodoro en curso ni las sesiones guardadas, porque cerrar, terminar, el ciclo y el descanso leen la copia de la sesión, nunca la configuración actual.
5. **Guardar y empezar es una sola operación.** El modal envía los valores solo si cambió alguno: `POST /tareas/{uuid}/pomodoros` con `{ configuracion, guardar_en }`, o `{ restablecer: true }` (§7). Las dos formas no se pueden mezclar: si llegan juntas, 400. En una transacción se valida, se guardan los valores y se inserta la sesión. Si el inicio falla (por ejemplo, 409 porque otra pestaña ya empezó uno), no se guarda nada. Sin cambios, el cuerpo va vacío y se usa lo guardado. El cliente nunca envía segundos ni horas: solo minutos y el ciclo, y el servidor los valida y los convierte.
6. **«Todas mis tareas»** guarda los valores como generales del usuario y **quita los propios de la tarea desde la que se abrió** (pone NULL), para que esa tarea siga lo que se acaba de elegir para todas. Las demás tareas con valores propios los conservan, por la prioridad. **«Solo esta tarea»** guarda los cuatro valores en la tarea.
7. **«Restablecer valores»** (decidido por Eduar el 2026-12-24) depende de la tarea, y su texto dice a qué valores vuelve:
   - **Si la tarea tiene valores propios:** el formulario muestra los **generales** del usuario (o los de fábrica, si el usuario no tiene generales), con el texto «Vuelve a tus valores generales: 30, 5, 15 y 4.». Al iniciar, el servidor deja las **4 columnas de la tarea en NULL**, y la tarea vuelve a seguir los generales. Mientras no se toque otro campo, no se muestra «Guardar los cambios en», porque no hay nada que elegir. El modal envía `{ "restablecer": true }`.
   - **Si la tarea no tiene valores propios:** el formulario carga los **de fábrica**, con el texto «Vuelve a los de fábrica: 25, 5, 15 y 4.». Si son distintos de los que había, cuenta como un cambio normal: aparece «Guardar los cambios en» y se guarda en la opción elegida.
   - Si después de restablecer se cambia algún campo, vuelve a ser un cambio normal y `restablecer` se descarta.
   - El botón se deshabilita si no hay nada que restablecer: la tarea no tiene valores propios y el formulario ya tiene los de fábrica.
   - Nada se guarda hasta pulsar «Iniciar pomodoro».
8. **Ciclo con duraciones distintas por tarea (RN-12, PA-15: Eduar eligió la opción A el 2026-12-24).** El contador es **del usuario y del día**, como hoy, pero cada pomodoro completado usa el ciclo de **su** sesión: se recorren en orden los completados del día; cada uno suma 1, y si el contador llega al ciclo de esa sesión (o lo pasa), ese pomodoro da descanso largo y el contador vuelve a 0. El pomodoro en curso muestra `mín(contador + 1, su ciclo)` de `su ciclo`. Se calcula en el modelo, en JavaScript, a partir de las sesiones del día, que son pocas. Nada extra se guarda.
9. **Sin inicio automático** del descanso ni del siguiente pomodoro (queda en el SRS §5 y en el ámbito como fuera de alcance).

## Ejemplo del ciclo con dos tareas
«Pagar arriendo» con descanso largo cada 4; «Revisar contrato» con descanso largo cada 2. En un mismo día:

| # | Tarea (ciclo) | Resultado | Contador antes → después | Se ve | Descanso |
|---|---|---|---|---|---|
| 1 | Pagar arriendo (4) | completado | 0 → 1 | «Pomodoro 1 de 4» | corto (el de Pagar arriendo) |
| 2 | Pagar arriendo (4) | completado | 1 → 2 | «2 de 4» | corto |
| 3 | Revisar contrato (2) | completado | 2 → 3, llega a 2 → **0** | «2 de 2» (tope) | **largo** (el de Revisar contrato) |
| 4 | Pagar arriendo (4) | interrumpido | 0 → 0 | «1 de 4» | — (no suma ni reinicia) |
| 5 | Pagar arriendo (4) | completado | 0 → 1 | «1 de 4» | corto |

## Alternativas para el ciclo que se descartaron (PA-15)
- **B. Ciclo por tarea:** cada tarea cuenta solo sus completados del día. Es simple y nunca da «3 de 2», pero quien alterna dos tareas tarda el doble en llegar al descanso largo, aunque haya trabajado lo mismo.
- **C. El ciclo solo es general:** «Descanso largo cada» se guarda únicamente como valor del usuario, y en la tarea solo las tres duraciones. Evita el caso de los ciclos distintos, pero el modal tendría un campo que no respeta «Solo esta tarea».

## Consecuencias
- Migración nueva (`ALTER TABLE`, con respaldo): 4 columnas y un CHECK en `usuarios` y en `tareas`; en `sesiones_pomodoro`, 3 columnas con `DEFAULT` igual a los valores de fábrica (las sesiones que ya existen quedan con 5, 15 y 4, que es lo que se usó) y un CHECK de rangos. El usuario `task_manager` ya tiene `UPDATE` sobre las dos tablas.
- Hay que cambiar el modelo (`iniciar` con la configuración, `conCiclo` con el recorrido del día), el controlador (cuerpo opcional y la respuesta con los valores de la sesión) y el validador (`pomodoro.validator.js`). También un endpoint nuevo para que el modal lea los valores que aplican: `GET /tareas/{uuid}/configuracion-pomodoro`.
- Las pruebas que hoy suponen 1500 s y el ciclo de 4 siguen valiendo con los valores de fábrica. Se agregan pruebas con valores propios de la tarea, generales del usuario, la prioridad, la instantánea (cambiar la configuración con un pomodoro en curso), los límites (400) y el ciclo con dos tareas.
- Dos pestañas que guardan la configuración al mismo tiempo: gana la última. Es un ajuste personal, sin datos de otros, así que no lleva columna `version` (estándar de BD §3.1 C), y cada sesión guarda su copia de todos modos.
