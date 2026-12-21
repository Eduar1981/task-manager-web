# ADR-019: El tiempo del pomodoro lo lleva el servidor

- Fecha: 2026-12-21   - Estado: Propuesta (se acepta con el mockup de la iteración 11)
- Relacionada con: ADR-010 (eliminación lógica), ADR-011 (API según el estándar)
- Requisitos: RF-13, RF-40 a RF-47, RN-07 a RN-09, RN-11, RN-12, RNF-22, RNF-23

## Contexto
El pomodoro de la iteración 11 tiene que medir tiempo real de trabajo para llevarlo a la hoja de tiempos. Eduar pidió:
1. Al recargar o al volver a entrar, el temporizador se recupera. Si el tiempo ya venció, se cierra con la duración planeada (máximo 25 min), nunca con más.
2. Si el JWT vence durante un pomodoro, el tiempo no se pierde.
3. La duración se guarda en segundos y la calcula el servidor. Un solo pomodoro activo por usuario, aunque haya dos pestañas abiertas.

El navegador no es un buen reloj para esto:
- Frena los `setInterval` de las pestañas de fondo, así que contar «un segundo por vuelta» se atrasa.
- Pierde todo al cerrar la pestaña.
- Su hora la controla el usuario: basta con cambiar la hora del computador o editar el JavaScript.

## Decisión
1. **El inicio lo guarda la base** (`inicio DEFAULT CURRENT_TIMESTAMP`). El fin y la duración también los calcula la base, con `NOW()` y `TIMESTAMPDIFF`. Los endpoints del pomodoro no aceptan cuerpo. El reloj es uno solo, el de MySQL: el servidor de Node no mezcla su propia hora.
2. **El navegador solo dibuja la cuenta regresiva.** Calcula `fin_planeado - ahora` en cada vuelta, corrigiendo la diferencia con la hora del servidor que viene en la respuesta (`ahora`). No cuenta segundos.
3. **Cierre «perezoso» del vencido.** No hay un proceso que vigile los pomodoros. Antes de cualquier operación de pomodoros de un usuario (también al sumar el tiempo invertido del detalle de una tarea y al exportar) se ejecuta un `UPDATE` que cierra los suyos vencidos, con `fin = inicio + 25 min` y `duracion_segundos = 1500`. Da igual cuándo vuelva el usuario: el resultado es el mismo que si el cierre hubiera ocurrido justo a los 25 min. Por eso un JWT vencido no pierde nada: el pomodoro está en la base, no en la sesión.
4. **Uno solo por usuario, garantizado por la base.** Una columna generada `en_curso_de = IF(resultado = 'en_curso', usuario_id, NULL)` lleva un índice `UNIQUE`. Un índice único admite muchos `NULL` pero no dos valores iguales. Si dos pestañas inician a la vez, una de las dos inserciones falla con `ER_DUP_ENTRY` y responde 409. Revisar «¿ya tiene uno?» antes de insertar no basta: entre la revisión y la inserción puede llegar la otra petición (condición de carrera).
5. **Eliminar o completar una tarea termina su pomodoro en curso** en la misma transacción, y sus sesiones se conservan (RN-11).
6. **El ciclo del descanso largo también lo calcula el servidor** (RN-12), contando los completados del día de Colombia. No se guarda un contador: el número sale de los datos, así que vuelve a 1 después del 4.º y al cambiar el día sin que nadie lo reinicie.
7. **Un solo huso, el de Colombia (−05:00),** en la sesión de MySQL, en `mysql2` y en Node (SDD §4.5). Así el resultado no cambia si el servidor de la base está en UTC.

## Alternativas descartadas
- **Solo `localStorage`:** no sobrevive a otro dispositivo, no evita dos pomodoros a la vez y el usuario puede editar el valor.
- **Un cron que cierre los vencidos cada minuto:** funciona, pero agrega una pieza más (y en local no hay cron). El cierre perezoso da el mismo resultado sin procesos extra. Si algún día se necesitan reportes en vivo, se puede sumar el cron sin cambiar la regla.
- **El cliente envía la duración al terminar:** es justo lo que no se puede confiar (RN-07).
- **Latido (*heartbeat*) cada minuto desde el navegador:** serviría para descontar el tiempo con la pestaña cerrada. Eduar pidió lo contrario: si vence, se cuentan los 25 min planeados.

## Consecuencias
- Un pomodoro vencido aparece como `en_curso` en la base hasta que el usuario vuelve. Para la app no importa, porque toda lectura cierra primero. Una consulta SQL hecha a mano sí lo verá así: está documentado en el SDD §4.2.
- Las pruebas no esperan 25 minutos: «adelantan el reloj» moviendo `inicio` en la base de pruebas.
- Necesita MySQL ≥ 5.7 o MariaDB ≥ 10.2 (columnas generadas e índice sobre ellas). Local: MariaDB 10.11. Hostinger: se confirma en la iteración 9.
- Concepto para el aprendizaje: en PHP se haría igual. La lección no es de Node, es de dónde poner la verdad (el servidor) y cómo dejar que la base garantice una regla (el índice único).

## Documentos actualizados
`02-srs.md` 1.6, `03-sdd.md` 1.17 (§2.4, §4, §5, §6, §9).
