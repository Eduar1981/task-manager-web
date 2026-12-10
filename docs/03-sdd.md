# SDD — Documento de Diseño de Software — task-manager-web

| Versión | Fecha | Estado | Autor |
|---|---|---|---|
| 1.2 | 2026-12-09 | En revisión | Eduar Corrales — Shonna Tech |

**Relacionado con:** `02-srs.md` (qué hace el sistema) y `04-guia-diseno.md` (cómo se ve). Este documento define **cómo** se construye.

## Control de versiones

| Versión | Fecha | Cambios | Requisitos afectados |
|---|---|---|---|
| 1.0 | 2026-12-05 | Versión inicial | — |
| 1.1 | 2026-12-05 | Frontend con Alpine.js + Fetch (§2.4); Alpine y CSP (§6.1); Hostinger confirmado (§12.2); decisiones D-07 a D-09 | RNF-15 a RNF-17 |
| 1.2 | 2026-12-09 | **Correcciones:** el script `test` pasa a `node --test` porque `node --test tests/` falla en Node 24 (§9, §10); se agrega `trust proxy` para producción detrás del proxy de Hostinger (§6, §12.2); la duración de la cookie debe coincidir con `JWT_EXPIRES_IN` (§7). **Precisión:** comportamiento de `app.listen` en Express 5, ya implementado (§8). **Formato del estándar:** encabezado, diagramas en Mermaid, decisiones de datos (§4.4), integraciones externas (§11), decisiones movidas a ADR (§13), trazabilidad RF → tablas → rutas (§14), preguntas abiertas (§15) | RNF-04, RNF-06, RNF-13 |

---

## 1. Stack tecnológico

| Capa | Tecnología | Motivo |
|---|---|---|
| Entorno de ejecución | Node.js 24.x | Objetivo del aprendizaje |
| Framework HTTP | Express 5.x | Estándar de facto, mínimo y fácil de entender |
| Módulos | ES Modules (`"type": "module"`, `import/export`) | Sintaxis moderna, igual a la del navegador (ADR-001). **Aplicado desde la etapa 1** |
| Base de datos | MySQL / MariaDB | Ya se domina; disponible en XAMPP y en Hostinger |
| Driver BD | `mysql2/promise` | Soporta async/await y consultas preparadas |
| Contraseñas | `bcrypt` | Hash seguro |
| Sesión | `jsonwebtoken` + `cookie-parser` | JWT en cookie httpOnly |
| Seguridad HTTP | `helmet`, `express-rate-limit` | Cabeceras seguras y límite de intentos |
| Configuración | `dotenv` | Variables de entorno idénticas en local y producción |
| Frontend | HTML + CSS (design tokens) + **Alpine.js 3** + Fetch | La API JSON queda intacta; se practica Fetch/async-await; Alpine evita manipular el DOM a mano; herramienta ya conocida |
| Iconos y fuente | Lucide (SVG) + Inter (`.woff2` local) | Definidos en la guía de diseño |
| Pruebas | `node:test` (integrado en Node) + `supertest` | Sin instalar frameworks de pruebas pesados |
| Desarrollo | `node --watch` | Reinicio automático sin instalar nodemon |
| Versionado | Git + GitHub (repo público) | Portafolio y despliegue |
| Producción | Hostinger (Web App Node.js) | Cuenta de hosting existente; plan confirmado |

## 2. Arquitectura

### 2.1 Vista general

```mermaid
flowchart TD
    N["Navegador<br/>HTML + CSS + Alpine.js + Fetch"]
    subgraph S["Node.js + Express (un solo proceso)"]
        ST["express.static → public/"]
        MW["Middlewares<br/>helmet · json · autenticar · validar"]
        R["Rutas /api/*"]
        C["Controladores"]
        M["Modelos"]
        E["manejarErrores"]
        MW --> R --> C --> M
        C -. error .-> E
    end
    DB[("MySQL / MariaDB")]
    N -- "GET archivos" --> ST
    N -- "HTTP/JSON + cookie" --> MW
    M -- "SQL preparado" --> DB
```

### 2.2 Patrón MVC y responsabilidades

| Capa | Carpeta | Responsabilidad |
|---|---|---|
| Rutas | `src/routes/` | Asocian método + URL con un controlador y sus middlewares |
| Controladores | `src/controllers/` | Leen la petición, llaman al modelo y arman la respuesta HTTP |
| Modelos | `src/models/` | Únicos que hablan con la base de datos (SQL) |
| Middlewares | `src/middlewares/` | Autenticación, validación, manejo de errores, 404 |
| Validadores | `src/validators/` | Reglas de validación de datos de entrada |
| Configuración | `src/config/` | Lectura de variables de entorno y pool de conexión |
| Vista | `public/` | Frontend estático (HTML + CSS + Alpine.js) que consume la API |

### 2.3 Flujo de una petición (ejemplo: crear tarea)

```mermaid
sequenceDiagram
    participant A as Alpine (navegador)
    participant X as Express
    participant V as validar(tareaSchema)
    participant C as tareasController
    participant M as TareaModel
    participant D as MySQL
    A->>X: POST /api/tareas (JSON + cookie)
    X->>X: express.json() y autenticar → req.usuario
    X->>V: revisa campos
    alt datos inválidos
        V-->>A: 400 con detalles por campo
    end
    V->>C: crear(req, res)
    C->>M: crear(usuarioId, datos)
    M->>D: INSERT … VALUES (?, ?, …)
    D-->>M: insertId
    M-->>C: tarea
    C-->>A: 201 tarea
    A->>A: agrega la tarea a la lista reactiva
```

1. En el navegador, el componente Alpine llama a `api.crearTarea(datos)`, que hace `fetch('POST /api/tareas', { body: JSON })` con la cookie de sesión.
2. `express.json()` convierte el body en un objeto.
3. El middleware `autenticar` verifica el JWT y añade `req.usuario`.
4. El middleware `validar(tareaSchema)` revisa los campos; si fallan → 400.
5. `tareasController.crear` llama a `TareaModel.crear(usuarioId, datos)`.
6. El modelo ejecuta `INSERT ...` con parámetros `?`.
7. El controlador responde `201` con la tarea creada.
8. Alpine agrega la tarea a su lista reactiva y la interfaz se actualiza sola.
9. Si algo lanza un error, Express 5 lo pasa automáticamente al middleware `manejarErrores`.

### 2.4 Organización del frontend con Alpine

| Archivo | Responsabilidad |
|---|---|
| `js/api.js` | Funciones `fetch` reutilizables (`listarTareas`, `crearTarea`…). Manejo común de errores y de 401 (redirige a login) |
| `js/componentes/tareas.js` | Componente Alpine `Alpine.data('tareas', ...)`: estado (lista, filtro, cargando) y métodos (crear, editar, completar, eliminar) |
| `js/componentes/auth.js` | Componentes de login y registro |
| `js/componentes/toast.js` | Mensajes de éxito/error (`Alpine.store('toast')`) |
| `js/main.js` | Registra los componentes y arranca Alpine |

Reglas:
- La lógica va en archivos `.js` registrados con `Alpine.data()`, **no** en expresiones largas dentro del HTML. Así el código queda ordenado y es compatible con la versión CSP de Alpine (ADR-009).
- El texto que viene del usuario se muestra con `x-text` (que usa `textContent`). **No se usa `x-html`.**

## 3. Estructura de carpetas

Estado: ✅ existe · ⏳ se crea en la etapa indicada.

```
task-manager-web/
├── public/                  # ⏳ 5B — Frontend
│   ├── index.html           # Lista de tareas
│   ├── login.html
│   ├── registro.html
│   ├── 404.html
│   ├── css/
│   │   ├── tokens.css       # Design tokens (de la guía de diseño)
│   │   └── estilos.css      # Estilos que usan los tokens
│   ├── fonts/               # Inter .woff2
│   ├── icons/               # SVG de Lucide usados
│   ├── img/logo.svg
│   ├── vendor/
│   │   └── alpine.min.js    # Alpine alojado localmente (sin CDN)
│   └── js/
│       ├── api.js
│       ├── main.js
│       └── componentes/
│           ├── tareas.js
│           ├── auth.js
│           └── toast.js
├── src/
│   ├── app.js               # ✅ Crea y configura la app Express (sin listen)
│   ├── server.js            # ✅ Arranca el servidor (listen) — punto de entrada
│   ├── config/              # ⏳ 4 y 6
│   │   ├── env.js           # Lee y valida variables de entorno
│   │   └── db.js            # Pool de conexiones mysql2
│   ├── routes/              # ⏳ 2 y 4
│   │   ├── index.js
│   │   ├── auth.routes.js
│   │   └── tareas.routes.js
│   ├── controllers/         # ⏳ 4
│   │   ├── auth.controller.js
│   │   └── tareas.controller.js
│   ├── models/              # ⏳ 4 y 6
│   │   ├── usuario.model.js
│   │   └── tarea.model.js
│   ├── middlewares/         # ⏳ 3 y 7
│   │   ├── autenticar.js
│   │   ├── validar.js
│   │   ├── noEncontrado.js
│   │   └── manejarErrores.js
│   └── validators/          # ⏳ 3
│       ├── auth.validator.js
│       └── tarea.validator.js
├── database/
│   └── schema.sql           # ⏳ 6 — Creación de tablas
├── tests/                   # ⏳ 8
│   ├── auth.test.js
│   └── tareas.test.js
├── docs/                    # ✅ Ámbito, SRS, SDD, guía, api.md, decisiones/, despliegues.md, plan
├── .env                     # NO se sube (en .gitignore)
├── .env.example             # ✅ Plantilla sin secretos (sí se sube)
├── .gitignore               # ✅
├── .gitattributes           # ✅ Finales de línea LF
├── package.json             # ✅
├── README.md                # ✅
├── CHANGELOG.md             # ✅
└── CLAUDE.md                # ✅
```

Separar `app.js` (configuración) de `server.js` (arranque) permite que las pruebas usen la app sin abrir un puerto.

## 4. Modelo de datos

### 4.1 Diagrama entidad-relación

```mermaid
erDiagram
    usuarios ||--o{ tareas : "tiene"
    usuarios {
        INT_UNSIGNED id PK
        VARCHAR nombre
        VARCHAR correo UK
        VARCHAR password_hash
        DATETIME creado_en
    }
    tareas {
        INT_UNSIGNED id PK
        INT_UNSIGNED usuario_id FK
        VARCHAR titulo
        TEXT descripcion
        ENUM prioridad
        DATE fecha_limite
        TINYINT completada
        DATETIME creado_en
        DATETIME actualizado_en
    }
```

> El modelo puede cambiar según PA-01 (columna `estado` para eliminación lógica) y PA-04 (tablas `auditoria` y `log_accesos`).

### 4.2 Tablas

**usuarios**
| Columna | Tipo | Nulo | Defecto | Restricción | Descripción |
|---|---|---|---|---|---|
| id | INT UNSIGNED | No | AUTO_INCREMENT | PK | Identificador |
| nombre | VARCHAR(100) | No | — | — | Nombre visible |
| correo | VARCHAR(150) | No | — | UNIQUE | Correo de inicio de sesión (RN-02) |
| password_hash | VARCHAR(255) | No | — | — | Hash bcrypt (RNF-01) |
| creado_en | DATETIME | No | CURRENT_TIMESTAMP | — | Fecha de registro |

**tareas**
| Columna | Tipo | Nulo | Defecto | Restricción | Descripción |
|---|---|---|---|---|---|
| id | INT UNSIGNED | No | AUTO_INCREMENT | PK | Identificador |
| usuario_id | INT UNSIGNED | No | — | FK → usuarios.id ON DELETE CASCADE | Dueño de la tarea (RN-01) |
| titulo | VARCHAR(150) | No | — | — | RF-20 |
| descripcion | TEXT | Sí | NULL | — | Máx. 1000 caracteres, validado en la app (RF-21) |
| prioridad | ENUM('baja','media','alta') | No | 'media' | — | RF-22 |
| fecha_limite | DATE | Sí | NULL | — | RF-23 |
| completada | TINYINT(1) | No | 0 | — | 0 = pendiente, 1 = completada |
| creado_en | DATETIME | No | CURRENT_TIMESTAMP | — | — |
| actualizado_en | DATETIME | No | CURRENT_TIMESTAMP ON UPDATE | — | — |

Índice: `idx_tareas_usuario (usuario_id, completada)`.

### 4.3 Script base (`database/schema.sql`)

```sql
CREATE TABLE IF NOT EXISTS usuarios (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  correo VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tareas (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT UNSIGNED NOT NULL,
  titulo VARCHAR(150) NOT NULL,
  descripcion TEXT NULL,
  prioridad ENUM('baja','media','alta') NOT NULL DEFAULT 'media',
  fecha_limite DATE NULL,
  completada TINYINT(1) NOT NULL DEFAULT 0,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_tareas_usuario FOREIGN KEY (usuario_id)
    REFERENCES usuarios(id) ON DELETE CASCADE,
  INDEX idx_tareas_usuario (usuario_id, completada)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

> En las etapas 2 a 5, los datos viven en un arreglo en memoria con la misma forma que la tabla `tareas`. En la etapa 6 se reemplaza solo el modelo: las rutas y los controladores no cambian. Esa es una de las lecciones de MVC.

### 4.4 Decisiones de datos del proyecto

| Tema | Decisión |
|---|---|
| Restauración de inactivos | Pendiente de PA-01 (hoy no hay inactivos: borrado físico) |
| Registros hijos al inactivar | Pendiente de PA-01. Hoy: al borrar un usuario se borran sus tareas (`ON DELETE CASCADE`); no hay función para borrar usuarios en esta versión |
| Duplicado con registro inactivo | No aplica mientras no haya usuarios inactivos. El correo es UNIQUE (RN-02) |
| Celular único | No aplica: el sistema no guarda celular |
| Retención de `log_accesos` | Pendiente de PA-04 |

## 5. Diseño de la API

El detalle por endpoint (cuerpo, límites, respuestas y errores) está en **`api.md`**.

**Formato de respuesta de éxito:** el recurso o la lista en JSON.
**Formato de error (siempre igual):**
```json
{ "error": { "mensaje": "Datos inválidos", "detalles": { "titulo": "Es obligatorio" } } }
```
> El estándar de APIs de Shonna Tech usa el prefijo `/api/v1` y el envoltorio `{ "ok", "mensaje", "datos" }`. Pendiente de decisión: **PA-02**.

| Método | Ruta | Body | Éxito | Errores |
|---|---|---|---|---|
| POST | `/api/auth/registro` | `{nombre, correo, password}` | 201 `{id, nombre, correo}` | 400, 409 |
| POST | `/api/auth/login` | `{correo, password}` | 200 + cookie `token` | 400, 401, 429 |
| POST | `/api/auth/logout` | — | 204 | 401 |
| GET | `/api/auth/me` | — | 200 `{id, nombre, correo}` | 401 |
| GET | `/api/tareas?estado=pendiente\|completada` | — | 200 `[tareas]` | 400, 401 |
| GET | `/api/tareas/:id` | — | 200 `tarea` | 401, 404 |
| POST | `/api/tareas` | `{titulo, descripcion?, prioridad?, fecha_limite?}` | 201 `tarea` | 400, 401 |
| PUT | `/api/tareas/:id` | `{titulo, descripcion?, prioridad?, fecha_limite?}` | 200 `tarea` | 400, 401, 404 |
| PATCH | `/api/tareas/:id/estado` | `{completada: true\|false}` | 200 `tarea` | 400, 401, 404 |
| DELETE | `/api/tareas/:id` | — | 204 | 401, 404 |
| GET | `/api/salud` | — | 200 `{estado:"ok", bd:"ok"}` | 503 |

**Regla de propiedad:** todas las consultas de tareas incluyen `WHERE id = ? AND usuario_id = ?`. Así, la tarea de otro usuario simplemente "no existe" (404). Por eso la API nunca responde 403 en esta versión.

## 6. Seguridad

| Amenaza | Medida |
|---|---|
| Robo de contraseñas | `bcrypt` con costo 12 |
| Inyección SQL | Solo `pool.execute(sql, [params])`; nunca concatenar strings |
| XSS / robo del token | JWT en cookie `httpOnly`; el texto del usuario se muestra con `x-text` (no `x-html`) |
| CSRF | Cookie `sameSite: 'strict'` y API solo JSON |
| Fuerza bruta | `express-rate-limit` en `/api/auth/login` (número de intentos y ventana de tiempo se fijan en la etapa 7) |
| IP real detrás de un proxy | En producción: `app.set('trust proxy', 1)`. Sin esto, detrás del proxy de Hostinger todas las peticiones parecen venir de la misma IP: el límite de intentos bloquearía a todos a la vez, y `express-rate-limit` avisa del error `ERR_ERL_UNEXPECTED_X_FORWARDED_FOR`. También permite que Express sepa que la conexión original es HTTPS (`req.secure`) |
| Cabeceras inseguras | `helmet()` con su CSP activa |
| Scripts externos | Alpine, fuentes e iconos alojados localmente; la CSP solo permite `'self'` (ADR-008) |
| Filtración de secretos | `.env` en `.gitignore`; `.env.example` sin valores reales (aplicado en la etapa 1) |
| Exposición de errores | `manejarErrores` oculta el stack si `NODE_ENV=production` |

### 6.1 Alpine.js y la CSP de `helmet`

La versión estándar de Alpine evalúa las expresiones de los atributos con `new Function()`. La CSP por defecto de `helmet` no incluye `'unsafe-eval'`, así que **la bloquea**.

| Opción | Cómo | Ventaja | Desventaja |
|---|---|---|---|
| **A (recomendada)** | Usar la versión CSP de Alpine (`@alpinejs/csp`) | Mantiene la CSP estricta | En el HTML solo se pueden usar referencias a propiedades y métodos del componente; la lógica va en archivos `.js` (que ya es la regla de §2.4) |
| B | Agregar `'unsafe-eval'` a `script-src` | Se puede escribir cualquier expresión en el HTML | Debilita la protección contra XSS |

Decisión final en la etapa 5B, probando con el código real. Se registrará como ADR.

## 7. Configuración (variables de entorno)

`.env.example` (hoy solo están activas `NODE_ENV` y `PORT`; el resto se activa en las etapas 6 y 7):
```
NODE_ENV=development
PORT=3000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=task_manager
JWT_SECRET=cambiar_por_una_cadena_larga_y_aleatoria
JWT_EXPIRES_IN=2h
```

- `src/config/env.js` lee estas variables y detiene la app con un mensaje claro si falta alguna obligatoria.
- La cookie `token` debe durar lo mismo que el JWT (`maxAge` calculado a partir de `JWT_EXPIRES_IN`). Si la cookie durara más, el navegador enviaría un token ya vencido; si durara menos, la sesión se cerraría antes de tiempo.

## 8. Manejo de errores

- Express 5 captura automáticamente los errores de funciones `async` en rutas y los envía al middleware de errores (en Express 4 había que hacerlo a mano).
- `noEncontrado.js` responde 404 a rutas de API inexistentes; las rutas web inexistentes muestran `404.html`.
- `manejarErrores.js` traduce errores conocidos (validación → 400, duplicado `ER_DUP_ENTRY` → 409) y el resto a 500.
- `server.js` maneja el error de `app.listen` (p. ej. `EADDRINUSE`, puerto ocupado). En Express 5, `app.listen(puerto, fn)` llama a `fn` **también cuando falla** y le pasa el error como primer argumento. Si no se revisa, se imprime un falso "Servidor funcionando" y el proceso termina en silencio (fue la causa del problema del 2026-12-01). **Implementado en la etapa 1:** muestra el motivo y termina con código 1.
- En el frontend, `api.js` convierte cualquier respuesta de error en un mensaje para el toast; un 401 redirige a `login.html`.

## 9. Estrategia de pruebas

| Nivel | Herramienta | Qué se prueba |
|---|---|---|
| Manual | Thunder Client / Postman / curl | Cada endpoint mientras se desarrolla |
| Integración | `node:test` + `supertest` | Registro, login, CRUD, propiedad de tareas, validaciones (criterios de aceptación de `02-srs.md`) |
| Navegador | Pruebas manuales guiadas | Flujos completos de la interfaz frente a los mockups |
| Accesibilidad | Checklist de la guía de diseño + Lighthouse (Chrome) | Contraste, teclado, foco, etiquetas |

- Base de datos de pruebas separada: `task_manager_test`.
- Script: `"test": "node --test"`. Sin argumentos, Node busca solo los archivos `*.test.js` (e ignora `node_modules`). **No usar `node --test tests/`**: desde Node 21 los argumentos son patrones de archivos y una carpeta no se acepta (comprobado en Node 24.21: la prueba falla).

## 10. Scripts de npm (`package.json`)

```json
{
  "type": "module",
  "main": "src/server.js",
  "scripts": {
    "dev": "node --watch src/server.js",
    "start": "node src/server.js",
    "test": "node --test"
  }
}
```

## 11. Integraciones externas

| Servicio | Para qué | Autenticación | Qué pasa si falla |
|---|---|---|---|
| — | Ninguna en esta versión | — | — |

GitHub y Hostinger son herramientas de desarrollo y despliegue, no integraciones en tiempo de ejecución.

## 12. Entornos y despliegue

### 12.1 Local
1. `npm install`
2. Crear la BD en phpMyAdmin/MySQL y ejecutar `database/schema.sql` (desde la etapa 6).
3. Copiar `.env.example` a `.env` y completarlo.
4. `npm run dev` → `http://localhost:3000`.

### 12.2 Producción (Hostinger)
El plan de Hostinger **admite Web Apps Node.js** (confirmado el 2026-12-05). Las apps se crean desde hPanel como Web App, importando un repositorio de GitHub o subiendo los archivos.

| Tema | Local | Producción |
|---|---|---|
| `NODE_ENV` | development | production |
| Puerto | 3000 (o `PORT`) | El que asigne Hostinger en `PORT` |
| HTTPS | No | Sí (RNF-05) |
| Cookie `secure` | No | Sí (RNF-04) |
| `trust proxy` | No hace falta | `1` (§6) |
| Errores | Con detalle | Sin stack (RNF-07) |

Pasos previstos (se confirmarán en la etapa 9 contra el panel real):
1. Crear la base de datos MySQL de producción en hPanel y ejecutar `schema.sql`.
2. Crear la Web App Node.js, conectar el repo `Eduar1981/task-manager-web` y elegir la versión de Node 24 (confirmar disponibilidad: PA-05).
3. Configurar el comando de inicio (`npm start`) y las variables de entorno de producción (`NODE_ENV=production`, datos de BD, `JWT_SECRET` nuevo).
4. Verificar que la app activa `trust proxy` en producción.
5. Asignar dominio o subdominio (p. ej. `tareas.shonnatech.com`, por confirmar) y activar SSL.
6. Verificar `GET /api/salud` y el flujo completo en el navegador.
7. Registrar la subida en `despliegues.md` y crear la etiqueta Git de la versión.

## 13. Decisiones de diseño registradas

Cada decisión tiene su ADR en `decisiones/`. Los antiguos códigos D-01 a D-09 corresponden a ADR-001 a ADR-009.

| ADR | Decisión | Estado |
|---|---|---|
| [ADR-001](decisiones/ADR-001-es-modules.md) | ES Modules en lugar de CommonJS | Aceptada |
| [ADR-002](decisiones/ADR-002-sql-directo-sin-orm.md) | SQL directo con `mysql2`, sin ORM | Aceptada |
| [ADR-003](decisiones/ADR-003-frontend-alpine-fetch.md) | Frontend con HTML + CSS + Alpine.js + Fetch | Aceptada |
| [ADR-004](decisiones/ADR-004-jwt-en-cookie-httponly.md) | JWT en cookie httpOnly | Aceptada |
| [ADR-005](decisiones/ADR-005-herramientas-integradas-de-node.md) | `node --watch` y `node:test` en lugar de nodemon y Jest | Aceptada |
| [ADR-006](decisiones/ADR-006-un-solo-servidor.md) | Un solo servidor para la API y el frontend | Aceptada |
| [ADR-007](decisiones/ADR-007-sin-htmx-en-v1.md) | Sin HTMX en la versión 1 | Aceptada |
| [ADR-008](decisiones/ADR-008-recursos-locales-sin-cdn.md) | Alpine, fuentes e iconos locales (sin CDN) | Aceptada |
| [ADR-009](decisiones/ADR-009-logica-alpine-en-archivos-js.md) | Lógica de Alpine en `.js` con `Alpine.data()` | Aceptada |

## 14. Trazabilidad

| RF | Módulo | Tablas | Rutas / endpoints |
|---|---|---|---|
| RF-01 a RF-03 | AUTH | usuarios | POST `/api/auth/registro` |
| RF-04 a RF-06 | AUTH | usuarios | POST `/api/auth/login` |
| RF-07 | AUTH | — | POST `/api/auth/logout` |
| RF-08 | AUTH | usuarios | GET `/api/auth/me` |
| RF-10 | TAREAS | tareas | POST `/api/tareas` |
| RF-11, RF-12, RF-18 | TAREAS | tareas | GET `/api/tareas?estado=` |
| RF-13 | TAREAS | tareas | GET `/api/tareas/:id` |
| RF-14 | TAREAS | tareas | PUT `/api/tareas/:id` |
| RF-15 | TAREAS | tareas | PATCH `/api/tareas/:id/estado` |
| RF-16 | TAREAS | tareas | DELETE `/api/tareas/:id` |
| RF-17 | TAREAS | tareas | Todas las rutas con `:id` (`WHERE id = ? AND usuario_id = ?`) |
| RF-20 a RF-24 | VAL | — | POST y PUT `/api/tareas`, POST `/api/auth/*` (`validators/`) |
| RF-30 | UI | — | `login.html`, `registro.html` |
| RF-31 a RF-34 | UI | — | `index.html` + `js/componentes/` |
| RF-35 | UI | — | `js/api.js` (401 → `login.html`) |

## 15. Preguntas abiertas

| ID | Pregunta | Opciones | Afecta |
|---|---|---|---|
| PA-02 | **Formato de la API.** El SDD usa `/api/...` y errores `{ "error": { "mensaje", "detalles" } }`. El estándar de APIs de Shonna Tech usa `/api/v1/...` y `{ "ok", "mensaje", "datos" }` también en las respuestas de éxito. ¿Cuál se usa? | **A.** Adoptar el estándar (`/api/v1` + envoltorio); cambian §5, `api.md`, `02-srs.md` §7.1 y el frontend `api.js`. **B.** Mantener el formato actual y registrar la excepción como ADR. **C.** Solo el prefijo `/api/v1`, sin envoltorio | §5, `api.md`, etapa 2 |
| PA-05 | ¿La Web App de Hostinger ofrece Node.js 24? | — | §12.2, R-06 |

PA-01 y PA-04 (eliminación lógica y auditoría, que cambian §4) están en `02-srs.md` §9.
