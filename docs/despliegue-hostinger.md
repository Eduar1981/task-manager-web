# Guía de despliegue en Hostinger — Enfoque (task-manager-web)

| Versión | Fecha | Estado | Autor |
|---|---|---|---|
| 1.0 | 2026-12-29 | Por revisar con el panel real | Eduar Corrales — Shonna Tech |

**Para quién:** quien sube la app a producción (hoy, Eduar).
**Relacionado con:** SDD §12.2 (entornos), §7 (variables), ADR-022 (limpieza de demos), ADR-023 (registro cerrado), ADR-024 (sesión), ADR-025 (mantenimiento por variable), ADR-026 (rama `produccion`), `despliegues.md` (registro) y el estándar de despliegue de Shonna Tech.

Algunos pasos dependen del panel de Hostinger y se confirmarán la primera vez. Están marcados con **(confirmar en hPanel)**.

---

## 1. Qué hay en producción

| Pieza | Valor |
|---|---|
| Dirección | `https://enfoque.shonnatech.com` |
| Servidor | Web App Node.js de Hostinger, conectada al repositorio `Eduar1981/task-manager-web` en GitHub |
| Rama que se despliega | `produccion` (ADR-026: `main` es la rama de trabajo). Solo recibe versiones etiquetadas de `main`, con `git merge --ff-only` |
| Node.js | 24 (`engines` en `package.json`). **(confirmar en hPanel: PA-05)** |
| Base de datos | MariaDB de Hostinger (12.3). La app exige 10.11.8 o superior y no funciona con MySQL: si la base no sirve, lo explica en el log y no arranca |
| Instalación de dependencias | `npm ci --omit=dev` (solo las de producción, exactamente las de `package-lock.json`) |
| Comando de inicio | `npm start` (= `node src/server.js`) |
| Puerto | El que asigne Hostinger en `PORT`. No se configura a mano |

## 2. Variables de entorno

Se escriben en las variables de la Web App en hPanel. **En producción no hay archivo `.env`**: si existiera, las variables del panel tienen prioridad. Ningún valor de esta guía es real; los secretos se generan nuevos para producción y nunca se copian de local.

| Variable | ¿Obligatoria? | Qué poner en producción | Si falta |
|---|---|---|---|
| `NODE_ENV` | Sí | `production` | La app arranca en modo desarrollo: sin cookies `Secure`, sin `trust proxy` y con el registro abierto. **No dejarla vacía** |
| `PORT` | La pone Hostinger | — | 3000 |
| `DB_HOST` | Sí | El servidor de MariaDB que muestra hPanel (suele ser `localhost`) | `127.0.0.1` |
| `DB_PORT` | No | El de hPanel, si no es 3306 | 3306 |
| `DB_USER` | Sí | El usuario de la base creado en hPanel | `task_manager` |
| `DB_PASSWORD` | Sí | Su contraseña | Vacía: la base rechaza la conexión |
| `DB_NAME` | Sí | El nombre de la base creada en hPanel (Hostinger le pone un prefijo) | `task_manager` |
| `JWT_SECRET` | Sí | 48 bytes aleatorios, nuevos | **No arranca.** Tampoco con el texto de ejemplo ni con menos de 32 caracteres |
| `CSRF_SECRET` | Sí | Otros 48 bytes aleatorios, distintos de `JWT_SECRET` | **No arranca** (igual que arriba, y si es igual a `JWT_SECRET`) |
| `JWT_EXPIRES_IN` | No | `2h` (sesión sin uso, ADR-024) | `2h` |
| `SESION_MAXIMA` | No | `12h` (tope desde el inicio de sesión) | `12h`. Menor que `JWT_EXPIRES_IN`: no arranca |
| `MANTENIMIENTO` | No | `false` (ver §4.2) | `false` |
| `REGISTRO_ABIERTO` | No | `false` mientras el registro siga cerrado (ADR-023) | Cerrado en producción |
| `DEMO_ACTIVA` | No | `false` hasta decidir los permisos de la base (§6) | Apagada |
| `DEMO_DURACION` | No | Solo con la demo encendida: `2h` | `2h` |
| `DEMO_MAXIMO_ACTIVAS` | No | Solo con la demo encendida: `50` | 50 |
| `DEMO_POR_IP` | No | Solo con la demo encendida: `5` | 5 |

Los secretos se generan en el equipo de Eduar, uno por variable:

```bash
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

Se copian directo al panel, sin pegarlos en chats, correos ni capturas. Cambiar `JWT_SECRET` cierra todas las sesiones abiertas; cambiar `CSRF_SECRET` obliga a recargar la página.

## 3. Primera instalación

No hay usuarios todavía, así que no hace falta el modo mantenimiento.

1. **Base de datos** (hPanel → Bases de datos):
   1. Crear la base y su usuario. Anotar host, nombre, usuario y contraseña en el gestor de contraseñas.
   2. En phpMyAdmin, revisar que la base use `utf8mb4_unicode_ci` (SDD §4.6).
   3. Ejecutar `database/schema.sql`. Ya trae todas las tablas y columnas de la 1.0.0: **no se ejecutan las migraciones**, que son para bases creadas antes.
   4. Permisos del usuario: ver §6.
2. **Web App** (hPanel → Sitios web → Node.js) **(confirmar en hPanel)**:
   1. Crearla desde GitHub, rama `produccion`, Node 24.
   2. Instalación: `npm ci --omit=dev`. Inicio: `npm start`.
   3. Cargar las variables de §2.
   4. Asignar `enfoque.shonnatech.com` y activar SSL con renovación automática.
3. **Arranque:** en el log de la Web App deben salir estas dos líneas y ningún error:
   ```
   Servidor funcionando en el puerto <puerto>
   Base de datos conectada: <nombre de la base>
   ```
   Si dice «La base de datos no es compatible», el log explica qué falta; la app no arranca hasta corregirlo.
4. Verificar con §5.
5. Registrar la subida en `despliegues.md` y crear la etiqueta (`git tag v1.0.0`, `git push --tags`).

**Sobre el aviso de `bcrypt` al instalar:** npm 11 puede decir que `bcrypt` tiene un script de instalación «not yet covered by allowScripts» y no lo ejecuta. No impide nada: `bcrypt` 6 trae versiones ya compiladas para `linux-x64`, y en el ensayo del 2026-12-29 cargó y comparó contraseñas sin ese script. Solo sería un problema en un servidor ARM o con `musl`: si el inicio de sesión falla con un error de `bcrypt`, revisar esto primero.

## 4. Actualizar a una versión nueva

Antes de cada actualización, en local:
- `npm test` en verde, `git status` limpio y `CHANGELOG.md` con la versión nueva.
- `npm audit --omit=dev` sin vulnerabilidades altas ni críticas.
- Etiqueta creada en `main` (`git tag vX.Y.Z`).

### 4.1 Sin cambios en la base de datos

1. Respaldo de la base (§4.3, paso 1).
2. Llevar la versión a la rama `produccion` (`git checkout produccion`, `git merge --ff-only vX.Y.Z`, `git push`) y desplegar **(confirmar en hPanel: si despliega solo al recibir el push o hay que pulsar «Redesplegar»)**.
3. Hostinger reinicia la app con `SIGTERM`. Desde la 1.0.0 el servidor **cierra en orden** (`helpers/cierre.js`):
   1. deja de aceptar conexiones;
   2. termina las peticiones en curso;
   3. detiene la limpieza de demos y cierra la base.

   Tiene un máximo de 10 s. Así nadie ve un error por el reinicio.
4. Verificar con §5: `/api/v1/salud` debe mostrar la versión nueva.

### 4.2 Con cambios en la base de datos: el orden corregido

**Qué estaba mal en el orden anterior** (SDD §12.2 hasta la versión 1.33: «poner `MANTENIMIENTO=true` y reiniciar; aplicar los cambios; volver a `false` y reiniciar»):
1. **No pedía un respaldo antes de tocar la base.**
2. **No decía cuándo se sube el código nuevo.**
   - Si se sube antes de la migración, el código nuevo corre contra la base vieja.
   - Si se sube después de quitar el mantenimiento, el código viejo atiende con la base nueva.

   En los dos casos la gente ve errores.
3. **El mantenimiento no detenía todo.** Las peticiones recibían 503, pero la limpieza de demos seguía borrando cada 15 minutos, también durante la migración. Se corrigió en el código el 2026-12-29: con `MANTENIMIENTO=true` la limpieza no se programa.

**El orden correcto** (con la variable `MANTENIMIENTO`, no con archivo bandera: ADR-025). El código nuevo solo arranca con la base ya migrada, y nadie lo usa hasta que todo está listo:

| # | Paso | Cómo se comprueba |
|---|---|---|
| 1 | **Respaldo.** Exportar la base desde phpMyAdmin como `bd_enfoque_AAAA-MM-DD_HHMM.sql`. Descargarla y guardarla fuera del servidor. Anotar la versión que está en producción | El `.sql` pesa algo razonable y abre |
| 2 | **Mantenimiento.** `MANTENIMIENTO=true` en las variables de la Web App y reiniciar (todavía con el código viejo) | En una ventana de incógnito, la página «En mantenimiento» con estado 503. En el log: «MODO MANTENIMIENTO ACTIVO» |
| 3 | **Migración.** En phpMyAdmin, con el usuario administrador, ejecutar los `database/migraciones/*.sql` nuevos en orden de fecha. Tener a mano su `_revertir.sql` | phpMyAdmin no muestra errores; la tabla tiene las columnas nuevas |
| 4 | **Código nuevo.** Llevar la etiqueta a `produccion` y desplegar, **sin quitar el mantenimiento** | En el log: «Servidor funcionando», «MODO MANTENIMIENTO ACTIVO» y «Base de datos conectada». Si dice «no es compatible», ir a §4.4 |
| 5 | **Abrir.** `MANTENIMIENTO=false` y reiniciar | En el log ya no sale «MODO MANTENIMIENTO ACTIVO» |
| 6 | **Verificar** con §5 | Todo en verde |
| 7 | **Registrar** en `despliegues.md` | — |

Durante el mantenimiento la página 503 se sirve con sus estilos, logo y fuentes (lo único que deja pasar). **Nadie puede entrar a probar**, tampoco Eduar: `/api/v1/salud` también responde 503. Por eso el paso 4 se comprueba en el log.

### 4.3 Volver atrás

Se vuelve atrás si falla el inicio de sesión o el flujo principal, si se dañan datos o si hay un problema de seguridad. No se intentan arreglos rápidos en producción.

1. `MANTENIMIENTO=true` y reiniciar.
2. Llevar `produccion` a la etiqueta anterior (`git reset --hard vX.Y.Z` en esa rama y `git push --force-with-lease`) y desplegar.
3. Si hubo migración, ejecutar su `_revertir.sql`. Si se dañaron datos, restaurar el respaldo del paso 1. Se pierde lo que la gente guardó después, así que se avisa antes.
4. `MANTENIMIENTO=false`, reiniciar y verificar con §5.
5. Anotar en `despliegues.md` qué pasó y por qué. Corregir en local y volver a desplegar con todo el proceso.

### 4.4 Si la app no arranca

El log de la Web App lo dice en español:

| Mensaje | Causa |
|---|---|
| «JWT_SECRET falta o es muy corto…» (o `CSRF_SECRET`, `SESION_MAXIMA`, `PORT`…) | Una variable falta o tiene un valor inválido. El mensaje dice cuál y cómo arreglarla |
| «La base de datos no es compatible…» | Versión de MariaDB o `innodb_snapshot_isolation`, SDD §4.6 |
| «Atención: la base de datos no está lista…» | La base no responde: host, usuario o contraseña. La app sigue viva y la API responde 503 hasta que la base conteste |

## 5. Verificación después de desplegar

En los primeros 15 minutos, desde una ventana de incógnito y desde el celular con datos móviles:

- [ ] `https://enfoque.shonnatech.com/api/v1/salud` responde `{"ok":true,"datos":{"estado":"en_linea","version":"<la nueva>"}}`.
- [ ] `http://` lleva a `https://` y el candado es válido.
- [ ] `/` sin haber entrado lleva al inicio de sesión, no a «Tu sesión expiró».
- [ ] Con el registro cerrado: «Registro cerrado» en `/registro.html`, sin formulario.
- [ ] Iniciar sesión y recorrer el flujo principal:
  - crear, editar, completar y eliminar una tarea de prueba;
  - tomar tiempo y terminar un pomodoro;
  - exportar tiempos.
- [ ] En el navegador (F12 → Aplicación → Cookies), `token` y `csrf_token` con `Secure` y `SameSite=Strict`, y `token` con `HttpOnly`.
- [ ] `/.env`, `/.git/config` y `/package.json` responden 404.
- [ ] Una página que no existe muestra la página 404 de Enfoque; ninguna página muestra errores técnicos.
- [ ] Ver el código fuente: ninguna dirección `localhost` ni de un CDN.
- [ ] El log de la Web App, sin errores nuevos.
- [ ] Las tareas de prueba quedan eliminadas.
- [ ] Revisar las cabeceras con Mozilla Observatory.

Ensayo local del 2026-12-29: clon limpio, `npm ci --omit=dev` y `NODE_ENV=production` contra `task_manager_test`.
- **Pasó todo lo que se puede probar sin Hostinger:** salud, redirección al inicio de sesión, CSP con `upgrade-insecure-requests`, HSTS, `nosniff`, sin `X-Powered-By`, compresión, registro cerrado (403), demo apagada (403), cookies `Secure`/`HttpOnly`/`SameSite=Strict`, CSRF, errores sin detalle técnico, 404 propias, `X-Forwarded-For` y cierre ordenado con código 0.
- **Queda para el servidor real:** HTTPS, el dominio y el SSL.

## 6. Pendientes antes de la primera subida

| Tema | Estado |
|---|---|
| **Permisos del usuario de la base** | Por decidir en Hostinger. La app necesita `SELECT`, `INSERT` y `UPDATE`. Necesita `DELETE` solo si se enciende la demo (la limpieza borra demos vencidas, ADR-022). hPanel suele dar todos los permisos al usuario que crea **(confirmar en hPanel si se pueden limitar)** |
| **Depuración de `log_accesos`** (más de 12 meses, SDD §4.4, **PA-16**) | **Pendiente:** no hay script todavía. Necesita `DELETE` sobre `log_accesos` y un cron de Hostinger. Puede esperar: la tabla tarda meses en crecer |
| **Node 24 en Hostinger** (PA-05) | Confirmar en hPanel al crear la Web App |
| **Si despliega solo al recibir un push** | Confirmar en hPanel. Cambia el paso 4 de §4.2: con despliegue automático, el `git push` a `produccion` **es** el despliegue |
