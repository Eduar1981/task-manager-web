# ADR-022: Borrado físico de las cuentas demo vencidas (excepción a «nunca DELETE»)

- Fecha: 2026-12-29   - Estado: Aceptada (decidido por Eduar el 2026-12-29)
- Relacionada con: ADR-010 (eliminación lógica), ADR-012 (registro de accesos), ADR-023 (registro cerrado), RF-54 a RF-58, RN-14, RN-16, SDD §4.6

## Contexto
La app se publica en Hostinger como demo de portafolio, con el registro cerrado (ADR-023). Quien quiere probarla pulsa «Probar la demo» y recibe una **cuenta temporal** con datos de ejemplo, que vence a las 2 horas (RF-54 a RF-57).

El estándar de base de datos de Shonna Tech y ADR-010 dicen que **nunca se borran filas**: «eliminar» cambia `estado` a `inactivo`. Con las demos eso no sirve:
- cada visitante deja una cuenta, 8 tareas y 5 pomodoros. Con 50 demos vigentes y 5 por IP cada hora, en un mes serían decenas de miles de filas que nadie va a volver a ver;
- son datos inventados, de nadie: no hay historial que cuidar;
- marcarlas como inactivas no libera espacio, y el plan de Hostinger tiene un límite.

## Decisión
**Las cuentas demo vencidas se borran de verdad (`DELETE`), con sus pomodoros y sus tareas.** Es la única excepción a ADR-010 y vale solo para cuentas demo.

**Qué se borra.** Las cuentas que cumplen las **tres** condiciones a la vez, que van en **cada** uno de los tres `DELETE`:
1. `es_demo = 1`: solo `usuario.crearDemo()` la escribe, y `usuario.crear()` escribe 0 de forma explícita;
2. `vence_en` anterior a la hora de corte;
3. `correo LIKE 'demo-%@demo.invalid'`: el registro rechaza ese dominio (RN-14), así que ninguna cuenta real lo puede tener.

Una cuenta real tiene `es_demo = 0` y `vence_en` NULL (regla `chk_usuarios_demo`): no cumple ninguna de las tres.

**Hora de corte.** Sale **una sola vez** de `SELECT NOW() - INTERVAL 5 MINUTE`, que no lee ninguna tabla. Se borra lo que venció hace **más de 5 minutos**. El margen evita borrar una cuenta mientras termina una petición que pasó `autenticar` justo antes de vencer. Una demo vencida hace menos de 5 minutos ya no entra (401 «La demo terminó…», RN-14), solo que todavía no se borra.

**Cómo.** En `src/models/demo.model.js` (`borrarVencidas()`), **en una transacción**, en este orden (las llaves foráneas son `ON DELETE RESTRICT`):
1. `sesiones_pomodoro` de esas cuentas;
2. `tareas` de esas cuentas, también las eliminadas;
3. `usuarios`.

`STRAIGHT_JOIN` hace que cada `DELETE` empiece por `usuarios` con el índice `idx_usuarios_demo`. Así solo se bloquean las filas de las demos vencidas, nunca las de una cuenta real.

**`log_accesos` no se borra.** No tiene llave foránea, así que sus filas pueden apuntar a un `usuario_id` que ya no existe. Se conserva el historial de accesos (ADR-012), que se depura a los 12 meses como el resto.

**Cuándo.** `src/helpers/limpieza-demos.js`:
- solo con `DEMO_ACTIVA=true`;
- una vez al arrancar el servidor y después **cada 15 minutos**;
- la programa `server.js`. `app.js` no, así que nunca corre sola en las pruebas, que cargan `app.js`;
- **no se cruza consigo misma:** si una vuelta sigue cuando toca la siguiente, la siguiente se salta;
- el reloj va con `unref()`: **no impide que el proceso se cierre**.

**Si falla** (un interbloqueo 1213, el usuario sin permiso de `DELETE`, la base apagada, una llave foránea): se **deshace todo** (`ROLLBACK`), se registra en `storage/logs/errores-AAAA-MM-DD.log` con el método `LIMPIEZA`, y se espera a la siguiente vuelta. **No detiene el servidor** ni afecta las peticiones.

**Una sola puerta.** `tests/limpieza-demos.test.js` falla si aparece un `DELETE … FROM` o un `TRUNCATE` en cualquier archivo de `src/` fuera de `models/demo.model.js`, y si alguno de los tres `DELETE` de ese archivo pierde una de las tres condiciones.

## Permisos de la base
Hoy el usuario de la app **no tiene `DELETE`** en `task_manager` (`database/usuario-app.sql`), solo en `task_manager_test`. **Esta decisión no cambia los permisos.** Mientras no se dé ese permiso, la limpieza falla, lo registra cada 15 minutos y no borra nada. Las demos vencidas siguen sin poder entrar.

Antes de encender la demo en Hostinger, Eduar decide cómo darlo. La recomendación es **solo sobre las tres tablas**, no sobre toda la base, y nunca sobre `log_accesos`:

```sql
GRANT DELETE ON task_manager.sesiones_pomodoro TO '<usuario>'@'<host>';
GRANT DELETE ON task_manager.tareas TO '<usuario>'@'<host>';
GRANT DELETE ON task_manager.usuarios TO '<usuario>'@'<host>';
```

En hPanel, el usuario de la base suele tener todos los permisos. Se revisa con `SHOW GRANTS` al crearla.

## Alternativas descartadas
- **Eliminación lógica de las demos (`estado = 'inactivo'`):** cumple el estándar, pero la base crece sin límite con datos inventados que nadie va a restaurar.
- **`ON DELETE CASCADE` en las llaves foráneas:** bastaría un solo `DELETE`, pero un borrado por error en `usuarios` se llevaría también las tareas y los tiempos de una cuenta real. Además, MariaDB no permite `CASCADE` con la columna generada `en_curso_de` (SDD §4.3).
- **Un cron de Hostinger con un script aparte:** necesita su propio acceso a la base y su propia configuración. El servidor ya está corriendo, y un `setInterval` en el mismo proceso usa el mismo pool y las mismas variables.
- **Borrar solo con `es_demo = 1`:** una sola barrera. Con las tres, un error en una (por ejemplo, un `UPDATE` a mano que deje `es_demo = 1` en una cuenta real) no basta para borrarla.
- **Leer primero las cuentas (`SELECT id …`) y después borrar por id:** sería un `SELECT` normal antes de los bloqueos, que con `innodb_snapshot_isolation = ON` puede dar 1020 (SDD §4.6).
- **Sin margen (borrar en cuanto vence):** una petición que pasó `autenticar` un segundo antes de vencer podría encontrarse sus tareas borradas a mitad de camino.

## Consecuencias
- Las demos no dejan rastro en `usuarios`, `tareas` ni `sesiones_pomodoro`. En `log_accesos` quedan sus eventos, con un `usuario_id` que ya no existe.
- Después de borrada, la cookie de una demo recibe 401 «Tu sesión no es válida. Inicia sesión de nuevo.». Antes de borrarla recibía «La demo terminó…». La interfaz (paso 5) trata los dos 401 igual: lleva al inicio.
- Una cuenta demo puede vivir hasta `DEMO_DURACION` + 5 minutos + 15 minutos en la base (2 h 20 min con los valores por defecto). No puede entrar en ese tiempo.
- Una vuelta que falla no deja nada a medias: la siguiente vuelve a intentar todo.
- El estándar se cumple en todo lo demás: las tareas de las cuentas reales se siguen eliminando con `estado`.

## Documentos actualizados
`02-srs.md` 1.16 (RF-58, RN-16), `03-sdd.md` 1.29 (§3, §4.4, §4.6, §7, §8, §9, §13, §14), `api.md` 1.15, `.env.example`, ADR-010 (nota de la excepción), `CHANGELOG.md`.
