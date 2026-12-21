# SDD — Documento de Diseño de Software — task-manager-web

| Versión | Fecha | Estado | Autor |
|---|---|---|---|
| 1.16 | 2026-12-21 | En revisión | Eduar Corrales — Shonna Tech |

**Relacionado con:** `02-srs.md` (qué hace el sistema) y `04-guia-diseno.md` (cómo se ve). Este documento define **cómo** se construye.

## Control de versiones

| Versión | Fecha | Cambios | Requisitos afectados |
|---|---|---|---|
| 1.0 | 2026-12-05 | Versión inicial | — |
| 1.1 | 2026-12-05 | Frontend con Alpine.js + Fetch (§2.4); Alpine y CSP (§6.1); Hostinger confirmado (§12.2); decisiones D-07 a D-09 | RNF-15 a RNF-17 |
| 1.2 | 2026-12-09 | **Correcciones:** el script `test` pasa a `node --test` porque `node --test tests/` falla en Node 24 (§9, §10); se agrega `trust proxy` para producción detrás del proxy de Hostinger (§6, §12.2); la duración de la cookie debe coincidir con `JWT_EXPIRES_IN` (§7). **Precisión:** comportamiento de `app.listen` en Express 5, ya implementado (§8). **Formato del estándar:** encabezado, diagramas en Mermaid, decisiones de datos (§4.4), integraciones externas (§11), decisiones movidas a ADR (§13), trazabilidad RF → tablas → rutas (§14), preguntas abiertas (§15) | RNF-04, RNF-06, RNF-13 |
| 1.3 | 2026-12-09 | Decisiones de Eduar (PA-01, PA-02, PA-04). **Datos:** columnas `uuid` y `estado` en `tareas`, `uuid` en `usuarios`, `actualizado_en` nulo hasta el primer cambio, llave foránea `ON DELETE RESTRICT`, nueva tabla `log_accesos`, decisiones de datos completas (§4). **API** según el estándar: `/api/v1`, formato `{ ok, mensaje, datos }`, `PATCH`, uuid, paginación (§5, ADR-011). **Estructura:** `src/helpers/` y las rutas de la etapa 2 (§3). ADR-010 a ADR-012. Nueva PA-13 (CSRF) | RF-12, RF-15, RF-16, RF-19, RNF-19 |
| 1.4 | 2026-12-09 | **Etapa 3 implementada:** validadores, middlewares de errores, 404/405/415 en JSON y log de errores en `storage/logs/` (§3, §8). **Fechas de la tarea** (ADR-013): `fecha_inicio` obligatoria, `fecha_fin_estimada` (reemplaza a `fecha_limite`), `completada_en`, campo calculado `vencida` (§4, §5). **Token CSRF** (ADR-014, §6, §7). PA-13 resuelta | RF-15, RF-18, RF-23, RN-05, RN-06, RNF-07, RNF-20 |
| 1.5 | 2026-12-10 | **Corrección:** el script `dev` pasa a `node --watch-path=src` porque `node --watch` reiniciaba el servidor con el primer POST al detectar `node_modules` (§2, §10) | — |
| 1.6 | 2026-12-15 | **Etapa 4 implementada:** `tareas.routes.js` dividido en `controllers/tareas.controller.js` y `models/tarea.model.js`; `config/env.js` valida `PORT` y `NODE_ENV`. El modelo es asíncrono desde ya y devuelve copias, para que en la etapa 6 solo cambie el modelo (§2.2, §3) | RNF-11 |
| 1.7 | 2026-12-15 | **Buscar y ordenar** la lista (PA-14, SRS 1.5): parámetros `buscar`, `orden` y `dir` en `GET /api/v1/tareas` (§5), cómo se hacen en SQL sin abrir la puerta a inyección (§5) y nota de rendimiento de la búsqueda (§4.2) | RF-25, RF-26, RF-36 |
| 1.8 | 2026-12-15 | **Etapa 5B, primer paso:** `helmet` con CSP estricta y `express.static` (§3, §6); decisión de §6.1 → **ADR-015** (Alpine versión CSP como módulo ES en `public/vendor/alpine-csp.esm.min.js`); iconos Lucide en línea dentro del HTML en lugar de la carpeta `icons/` (§3) | RNF-15 a RNF-18, RF-31, RF-33, RF-36 |
| 1.9 | 2026-12-15 | **Etapa 5B, segundo paso:** organización del frontend (§2.4, §3): el formulario de crear y editar sale de `tareas.js` a `formulario-tarea.js`; `toast.js` pasa a llamarse `avisos.js` (`Alpine.store('avisos')`); nueva carpeta `js/utilidades/` con `fechas.js` | RF-30, RF-32, RF-34 |
| 1.10 | 2026-12-17 | **Páginas de error (P-08):** las páginas van en `public/errores/` (404 y 500 ahora; 401 y 403 en la etapa 7; 503 con el despliegue). Nuevo middleware `paginas-error.js`: una dirección web que no existe muestra la página 404 y un error del servidor en una ruta web, la 500; la API sigue respondiendo en JSON (§3, §8). "Sin conexión": aviso dentro de la app (`conexion.js`) y página propia servida por un **Service Worker** (`public/sw.js`, ADR-017) al abrir o recargar sin red. Una ruta de la API que no existe muestra la página 404 si la pide el navegador (`Accept: text/html`) y JSON para los programas (ADR-016) | RNF-07, RNF-20 |
| 1.12 | 2026-12-19 | **Etapa 6, base de datos:** `.env` se carga con `process.loadEnvFile()` de Node en lugar de `dotenv` (§1, §7, **ADR-018**); usuario propio de la app `task_manager` con permisos mínimos, sin `DELETE` en producción, creado con `database/usuario-app.sql` (§7); `config/db.js` con pool de `mysql2`; la base caída o mal configurada responde **503** en la API y en `/salud`, y `server.js` avisa al arrancar qué corregir (§8) | RNF-02, RNF-03, RNF-12 |
| 1.13 | 2026-12-19 | **Etapa 7, pasos 1 y 2:** límite de intentos decidido por Eduar: login 5 fallidos cada 15 min por IP + correo (los exitosos no cuentan), registro 5 cuentas creadas por hora por IP (§6); token CSRF atado al usuario (HMAC del uuid + valor aleatorio) y repuesto por `GET /auth/me` si falta (§6); `trust proxy` solo en producción | RNF-06, RNF-19, RNF-20 |
| 1.16 | 2026-12-21 | **Etapa 9, preparación:** modo mantenimiento con la variable `MANTENIMIENTO` (middleware `mantenimiento.js` y página `503.html`, §3, §7, §8, §12.2); los archivos en camelCase pasan a minúsculas con guiones, como pide la regla del proyecto (`registrar-error.js`, `verificar-csrf.js`, `log-acceso.model.js`…, §3); `schema.sql` ya no crea el usuario de prueba | RNF-05, RNF-07 |
| 1.15 | 2026-12-19 | **Etapa 8, pruebas automáticas:** seis archivos en `tests/` y un apoyo común `tests/ayudas/preparar.js` que fuerza `task_manager_test` antes de cargar la app y se niega a borrar en otra base; los archivos corren uno tras otro (`--test-concurrency=1`) porque cada uno vacía la base al empezar (§3, §9, §10) | RNF-13 |
| 1.14 | 2026-12-19 | **Etapa 7, paso 3 (interfaz):** las páginas privadas se protegen en el servidor con `paginas-privadas.js`, antes de `express.static`: `/` sin sesión → 303 a `login.html`; con sesión vencida o alterada → página 401; `login.html` y `registro.html` con sesión → 303 a `/` (RF-35). En el frontend un 401 de la API lleva a `errores/401.html` (antes decía `login.html`: así el usuario sabe por qué salió) y un 403 pide un token CSRF nuevo y reintenta una vez antes de ir a `errores/403.html` (§3, §8). Borrador del formulario por usuario (estándar §3.4) y se borra al cerrar sesión | RF-01 a RF-08, RF-35, RNF-20 |
| 1.11 | 2026-12-19 | **Accesibilidad y rendimiento (5B):** compresión de respuestas con `compression` (§1); la lista dibuja solo la vista visible, tarjetas o tabla, con `x-if` (§2.4); `modulepreload` de los módulos del frontend; parche local de Alpine CSP (ADR-015) | RNF-16 |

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
| Compresión | `compression` (middleware oficial de Express) | Respuestas de texto comprimidas con gzip o brotli: la página pasa de ~250 KiB a ~136 KiB (etapa 5B) |
| Configuración | `process.loadEnvFile()` (integrado en Node) | Lee `.env` sin instalar `dotenv`; las variables del sistema (Hostinger, pruebas) tienen prioridad (ADR-018) |
| Frontend | HTML + CSS (design tokens) + **Alpine.js 3** + Fetch | La API JSON queda intacta; se practica Fetch/async-await; Alpine evita manipular el DOM a mano; herramienta ya conocida |
| Iconos y fuente | Lucide (SVG) + Inter (`.woff2` local) | Definidos en la guía de diseño |
| Pruebas | `node:test` (integrado en Node) + `supertest` | Sin instalar frameworks de pruebas pesados |
| Desarrollo | `node --watch-path=src` | Reinicio automático sin instalar nodemon; solo vigila `src/` |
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
| Controladores | `src/controllers/` | Leen la petición, llaman al modelo y arman la respuesta HTTP (incluida la forma pública del registro: qué campos ve el cliente) |
| Modelos | `src/models/` | Únicos que tocan los datos (hoy un arreglo en memoria; SQL desde la etapa 6). Funciones `async` que devuelven copias |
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
    A->>X: POST /api/v1/tareas (JSON + cookie)
    X->>X: express.json() y autenticar → req.usuario
    X->>V: revisa campos
    alt datos inválidos
        V-->>A: 400 con detalles por campo
    end
    V->>C: crear(req, res)
    C->>M: crear(usuarioId, datos)
    M->>D: INSERT … (uuid, …, estado) VALUES (?, ?, …, 'activo')
    D-->>M: insertId
    M-->>C: tarea
    C-->>A: 201 { ok, mensaje, datos }
    A->>A: agrega la tarea a la lista reactiva
```

1. En el navegador, el componente Alpine llama a `api.crearTarea(datos)`, que hace `fetch('POST /api/v1/tareas', { body: JSON })` con la cookie de sesión.
2. `express.json()` convierte el body en un objeto.
3. El middleware `autenticar` verifica el JWT y añade `req.usuario`.
4. El middleware `validar(tareaSchema)` revisa los campos; si fallan → 400.
5. `tareasController.crear` llama a `TareaModel.crear(usuarioId, datos)`.
6. El modelo genera el `uuid` y ejecuta `INSERT ...` con parámetros `?` y `estado = 'activo'` explícito.
7. El controlador responde `201` con `{ ok: true, mensaje: "Tarea creada.", datos: tarea }` usando `responderExito`.
8. Alpine agrega la tarea a su lista reactiva y la interfaz se actualiza sola.
9. Si algo lanza un error, Express 5 lo pasa automáticamente al middleware `manejarErrores`.

### 2.4 Organización del frontend con Alpine

| Archivo | Responsabilidad |
|---|---|
| `js/api.js` | Funciones `fetch` reutilizables (`listarTareas`, `crearTarea`…). Manejo común de errores y de 401 (redirige a login) |
| `js/componentes/tareas.js` | Componente Alpine `Alpine.data('tareas', ...)`: lista (buscar, filtrar, ordenar, paginar), menú ⋮, detalle, completar y eliminar. Se une con `formulario-tarea.js` en un solo componente |
| `js/componentes/formulario-tarea.js` | Formulario de crear y editar (P-05): validación en tiempo real con los límites del validador, errores del servidor por campo y borrador en `localStorage` |
| `js/componentes/auth.js` | Componentes de login y registro |
| `js/componentes/avisos.js` | Avisos (toasts) de éxito y error: `Alpine.store('avisos')`, que cualquier componente usa, y el componente que los dibuja |
| `js/utilidades/fechas.js` | Fecha de hoy en Colombia y fechas en formato es-CO |
| `js/main.js` | Registra los componentes y arranca Alpine |

Reglas:
- La lógica va en archivos `.js` registrados con `Alpine.data()`, **no** en expresiones largas dentro del HTML. Así el código queda ordenado y es compatible con la versión CSP de Alpine (ADR-009).
- El texto que viene del usuario se muestra con `x-text` (que usa `textContent`). **No se usa `x-html`.**

## 3. Estructura de carpetas

Estado: ✅ existe · ⏳ se crea en la etapa indicada.

```
task-manager-web/
├── public/                  # 🔶 5B — Frontend (express.static)
│   ├── index.html           # ✅ 5B — Lista de tareas (P-03, P-04)
│   ├── login.html           # ✅ 7 — P-01 Inicio de sesión
│   ├── registro.html        # ✅ 7 — P-02 Registro (entra solo al crear la cuenta)
│   ├── sw.js                # ✅ 5B — Service Worker: página "Sin conexión" al abrir sin red (ADR-017)
│   ├── errores/             # ✅ 5B/7 — Páginas P-08 sin JavaScript: 401, 403, 404, 500, 503 (mantenimiento) y sin-conexion.html
│   ├── css/
│   │   ├── tokens.css       # ✅ 5B — Design tokens (de la guía de diseño)
│   │   └── estilos.css      # ✅ 5B — Estilos que usan los tokens (mobile-first)
│   ├── fonts/               # ✅ 5B — Inter .woff2 (400–700) + licencia OFL
│   ├── img/logo.svg         # ✅ 5B — Logo y favicon
│   ├── vendor/
│   │   └── alpine-csp.esm.min.js # ✅ 5B — Alpine CSP 3.17.6, local (ADR-008, ADR-015)
│   └── js/                  # Iconos Lucide: SVG en línea dentro del HTML (sin carpeta icons/)
│       ├── api.js           # ✅ 5B — Único archivo que usa fetch
│       ├── main.js          # ✅ 5B — Registra componentes y arranca Alpine (lista)
│       ├── cuenta.js        # ✅ 7 — Lo mismo para login.html y registro.html
│       ├── componentes/
│       │   ├── tareas.js    # ✅ 5B — Lista, menú ⋮, detalle, completar y eliminar
│       │   ├── formulario-tarea.js # ✅ 5B — Crear y editar (P-05) con borrador
│       │   ├── avisos.js    # ✅ 5B — Toasts de éxito y error (P-07)
│       │   ├── conexion.js  # ✅ 5B — Aviso "Sin conexión" (P-08); al volver se recarga la lista
│       │   ├── auth.js      # ✅ 7 — Formularios de login y registro con validación en tiempo real
│       │   └── sesion.js    # ✅ 7 — Nombre del usuario y «Cerrar sesión» en la cabecera
│       └── utilidades/
│           ├── fechas.js    # ✅ 5B — Hoy en Colombia y formatos es-CO
│           └── combinar.js  # ✅ 7 — Une dos objetos de Alpine sin perder sus getters
├── src/
│   ├── app.js               # ✅ Crea y configura la app Express (sin listen)
│   ├── server.js            # ✅ Arranca el servidor (listen) — punto de entrada
│   ├── config/
│   │   ├── env.js           # ✅ 4 — Lee y valida PORT y NODE_ENV (BD en la etapa 6)
│   │   └── db.js            # ✅ 6 — Pool de conexiones mysql2
│   ├── helpers/             # ✅ 2–3
│   │   ├── respuestas.js    # responderExito / responderError (formato único)
│   │   ├── fechas.js        # Fechas en hora de Colombia; validar AAAA-MM-DD
│   │   ├── sesion.js        # ✅ 7 — Cookie de sesión (JWT) y token CSRF
│   │   └── registrar-error.js # Detalle técnico → storage/logs/errores-AAAA-MM-DD.log
│   ├── routes/
│   │   ├── index.js         # ✅ 2 — monta todo bajo /api/v1 + /salud
│   │   ├── auth.routes.js   # ✅ 7
│   │   └── tareas.routes.js # ✅ 4 — solo método + URL + middlewares + controlador
│   ├── controllers/
│   │   ├── auth.controller.js   # ✅ 7
│   │   └── tareas.controller.js # ✅ 4 — lee la petición, llama al modelo, responde
│   ├── models/
│   │   ├── usuario.model.js # ✅ 7
│   │   ├── log-acceso.model.js # ✅ 7 — log_accesos (nunca lanza error)
│   │   └── tarea.model.js   # ✅ 6 — SQL con consultas preparadas
│   ├── middlewares/
│   │   ├── autenticar.js    # ✅ 7 — 401 sin sesión; deja req.usuario
│   │   ├── verificar-csrf.js # ✅ 7 (ADR-014) — 403 sin token CSRF válido
│   │   ├── limitar-intentos.js # ✅ 7 — 429 en login y registro
│   │   ├── paginas-privadas.js # ✅ 7 — / exige sesión; login y registro llevan a / si ya la hay
│   │   ├── mantenimiento.js # ✅ 9 — Con MANTENIMIENTO=true todo responde 503
│   │   ├── validar.js       # ✅ 3 — ejecuta un validador; 400 con errores por campo
│   │   ├── exigir-json.js    # ✅ 3 — 415 si el cuerpo no es JSON
│   │   ├── no-encontrado.js  # ✅ 3 — 404 y 405 en JSON (ruta inexistente pedida por el navegador: página 404, ADR-016)
│   │   ├── paginas-error.js  # ✅ 5B — Páginas 404 y 500 para el navegador (P-08)
│   │   └── manejar-errores.js # ✅ 3 — JSON mal formado 400, >1 MB 413, resto 500 sin detalles
│   └── validators/
│       ├── comunes.js       # ✅ 7 — Lo compartido por los validadores
│       ├── auth.validator.js  # ✅ 7
│       └── tarea.validator.js # ✅ 3 — RF-20 a RF-24 y fechas (ADR-013)
├── database/
│   ├── schema.sql           # ✅ 6 — Creación de tablas
│   ├── usuario-app.sql      # ✅ 6 — Usuario de la app con permisos mínimos
│   └── pasar-tareas-de-prueba.sql # ✅ 7 — Tareas del usuario de prueba a la cuenta real
├── storage/logs/            # ✅ 3 — errores técnicos, uno por día (en .gitignore)
├── tests/                   # ✅ 8 — npm test (node:test + supertest, base task_manager_test)
│   ├── ayudas/preparar.js   # Base de pruebas, app sin puerto, usuarios y sesión con CSRF
│   ├── auth.test.js         # RF-01 a RF-08: registro, login, JWT, tokens alterados, logout
│   ├── seguridad.test.js    # CSRF, log_accesos, páginas privadas (RF-35), cabeceras
│   ├── limites.test.js      # Límite de intentos (RNF-06), en su propio proceso
│   ├── tareas.test.js       # RF-10 a RF-17, RF-20 a RF-24, RN-01 a RN-06
│   ├── lista.test.js        # RF-12, RF-18, RF-19, RF-25, RF-26
│   └── errores.test.js      # 404/405/400/413/415, texto dañado, 500 sin detalles
├── docs/                    # ✅ Ámbito, SRS, SDD, guía, api.md, api.http, decisiones/, despliegues.md, plan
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

Reglas aplicadas del estándar de base de datos: InnoDB y `utf8mb4_unicode_ci`; `estado` con CHECK e índice; `uuid` público en los recursos que van en una URL; llaves foráneas `ON DELETE RESTRICT`; `actualizado_en` nulo hasta el primer cambio. Excepción: no hay tabla `auditoria` (ADR-012).

### 4.1 Diagrama entidad-relación

```mermaid
erDiagram
    usuarios ||--o{ tareas : "tiene"
    usuarios ||--o{ log_accesos : "genera"
    usuarios {
        INT_UNSIGNED id PK
        CHAR36 uuid UK
        VARCHAR nombre
        VARCHAR correo UK
        VARCHAR password_hash
        VARCHAR estado
        DATETIME creado_en
        DATETIME actualizado_en
    }
    tareas {
        INT_UNSIGNED id PK
        CHAR36 uuid UK
        INT_UNSIGNED usuario_id FK
        VARCHAR titulo
        TEXT descripcion
        ENUM prioridad
        DATE fecha_inicio
        DATE fecha_fin_estimada
        TINYINT completada
        DATETIME completada_en
        VARCHAR estado
        DATETIME creado_en
        DATETIME actualizado_en
    }
    log_accesos {
        BIGINT_UNSIGNED id PK
        INT_UNSIGNED usuario_id
        VARCHAR usuario_intentado
        VARCHAR evento
        VARCHAR detalle
        VARCHAR ip
        VARCHAR navegador
        DATETIME fecha_hora
    }
```

### 4.2 Tablas

**usuarios**
| Columna | Tipo | Nulo | Defecto | Restricción | Descripción |
|---|---|---|---|---|---|
| id | INT UNSIGNED | No | AUTO_INCREMENT | PK | Identificador interno (nunca sale en la API) |
| uuid | CHAR(36) | No | — | UNIQUE | Identificador público (UUID v4, lo genera el backend) |
| nombre | VARCHAR(100) | No | — | — | Nombre visible |
| correo | VARCHAR(150) | No | — | UNIQUE | Correo de inicio de sesión, en minúsculas (RN-02) |
| password_hash | VARCHAR(255) | No | — | — | Hash bcrypt (RNF-01) |
| estado | VARCHAR(8) | No | 'activo' | CHECK activo/inactivo | Los usuarios no se inactivan en la v1; la columna se incluye por el estándar |
| creado_en | DATETIME | No | CURRENT_TIMESTAMP | — | Fecha de registro |
| actualizado_en | DATETIME | Sí | NULL, ON UPDATE CURRENT_TIMESTAMP | — | Último cambio |

**tareas**
| Columna | Tipo | Nulo | Defecto | Restricción | Descripción |
|---|---|---|---|---|---|
| id | INT UNSIGNED | No | AUTO_INCREMENT | PK | Identificador interno (nunca sale en la API) |
| uuid | CHAR(36) | No | — | UNIQUE | Identificador público, el que va en la URL (ADR-011) |
| usuario_id | INT UNSIGNED | No | — | FK → usuarios.id ON DELETE RESTRICT | Dueño de la tarea (RN-01) |
| titulo | VARCHAR(150) | No | — | — | RF-20 |
| descripcion | TEXT | Sí | NULL | — | Máx. 1000 caracteres, validado en la app (RF-21) |
| prioridad | ENUM('baja','media','alta') | No | 'media' | — | RF-22 |
| fecha_inicio | DATE | No | — | — | Obligatoria; si no se envía, hoy (ADR-013, RF-23) |
| fecha_fin_estimada | DATE | Sí | NULL | CHECK ≥ fecha_inicio | Fin aproximado (ADR-013) |
| completada | TINYINT(1) | No | 0 | — | 0 = pendiente, 1 = completada (no confundir con `estado`) |
| completada_en | DATETIME | Sí | NULL | — | Cierre real: lo pone el servidor al completar; se borra al reabrir (RN-06) |
| estado | VARCHAR(8) | No | 'activo' | CHECK activo/inactivo | Eliminación lógica (RN-04, ADR-010) |
| creado_en | DATETIME | No | CURRENT_TIMESTAMP | — | — |
| actualizado_en | DATETIME | Sí | NULL, ON UPDATE CURRENT_TIMESTAMP | — | Último cambio |

Índices: `idx_tareas_usuario (usuario_id, estado, completada, fecha_fin_estimada)` para la lista y el orden del usuario (RF-18).

`vencida` **no es una columna**: se calcula al responder (pendiente y `fecha_fin_estimada` < hoy en Colombia, RN-05).

La búsqueda (RF-25) usa `LIKE '%texto%'`, que no aprovecha índices: recorre las tareas activas **del usuario** (el índice ya filtra por `usuario_id`). Para una lista personal de cientos de tareas es suficiente; si algún día fueran decenas de miles, se evaluaría un índice `FULLTEXT`. La intercalación `utf8mb4_unicode_ci` hace que la búsqueda ignore mayúsculas y tildes sin código extra.

**log_accesos** (estándar de BD §4.1, ADR-012)
| Columna | Tipo | Nulo | Defecto | Restricción | Descripción |
|---|---|---|---|---|---|
| id | BIGINT UNSIGNED | No | AUTO_INCREMENT | PK | — |
| usuario_id | INT UNSIGNED | Sí | NULL | Índice | NULL si el correo no existe |
| usuario_intentado | VARCHAR(150) | Sí | NULL | — | Correo escrito en un login fallido |
| evento | VARCHAR(30) | No | — | Índice | `login_exitoso`, `login_fallido`, `logout`, `sesion_expirada`, `cuenta_bloqueada` |
| detalle | VARCHAR(255) | Sí | NULL | — | — |
| ip | VARCHAR(45) | Sí | NULL | — | IPv4 o IPv6 (requiere `trust proxy`, §6) |
| navegador | VARCHAR(255) | Sí | NULL | — | User agent |
| fecha_hora | DATETIME | No | CURRENT_TIMESTAMP | Índice | — |

Solo recibe INSERT. Nunca guarda contraseñas. Retención de 12 meses (§4.4).

### 4.3 Script base (`database/schema.sql`, etapa 6)

```sql
SET time_zone = '-05:00';

CREATE TABLE IF NOT EXISTS usuarios (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  uuid CHAR(36) NOT NULL,
  nombre VARCHAR(100) NOT NULL,
  correo VARCHAR(150) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  estado VARCHAR(8) NOT NULL DEFAULT 'activo',
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_usuarios_uuid UNIQUE (uuid),
  CONSTRAINT uq_usuarios_correo UNIQUE (correo),
  CONSTRAINT chk_usuarios_estado CHECK (estado IN ('activo', 'inactivo')),
  INDEX idx_usuarios_estado (estado)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tareas (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  uuid CHAR(36) NOT NULL,
  usuario_id INT UNSIGNED NOT NULL,
  titulo VARCHAR(150) NOT NULL,
  descripcion TEXT NULL,
  prioridad ENUM('baja','media','alta') NOT NULL DEFAULT 'media',
  fecha_inicio DATE NOT NULL,
  fecha_fin_estimada DATE NULL,
  completada TINYINT(1) NOT NULL DEFAULT 0,
  completada_en DATETIME NULL,
  estado VARCHAR(8) NOT NULL DEFAULT 'activo',
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_tareas_uuid UNIQUE (uuid),
  CONSTRAINT fk_tareas_usuarios FOREIGN KEY (usuario_id)
    REFERENCES usuarios(id) ON DELETE RESTRICT,
  CONSTRAINT chk_tareas_estado CHECK (estado IN ('activo', 'inactivo')),
  CONSTRAINT chk_tareas_fechas CHECK (fecha_fin_estimada IS NULL OR fecha_fin_estimada >= fecha_inicio),
  INDEX idx_tareas_usuario (usuario_id, estado, completada, fecha_fin_estimada)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS log_accesos (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT UNSIGNED NULL,
  usuario_intentado VARCHAR(150) NULL,
  evento VARCHAR(30) NOT NULL,
  detalle VARCHAR(255) NULL,
  ip VARCHAR(45) NULL,
  navegador VARCHAR(255) NULL,
  fecha_hora DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_log_accesos_usuario (usuario_id),
  INDEX idx_log_accesos_evento (evento),
  INDEX idx_log_accesos_fecha (fecha_hora)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

> MySQL aplica los `CHECK` desde la versión 8.0.16 y MariaDB desde la 10.2. En versiones anteriores se ignoran, y la validación del backend sigue siendo la protección principal.

> En las etapas 2 a 5 los datos viven en un arreglo en memoria con la misma forma que la tabla `tareas` (incluidos `uuid` y `estado`). En la etapa 6 se reemplaza solo el modelo: las rutas y los controladores no cambian. Esa es una de las lecciones de MVC.

### 4.4 Decisiones de datos del proyecto

| Tema | Decisión |
|---|---|
| Restauración de inactivos | Nadie, en la versión 1 (ADR-010). Papelera en la versión 2 |
| Registros hijos al inactivar | Las tareas no tienen hijos. Los usuarios no se inactivan en la v1; la llave foránea es `RESTRICT` |
| Duplicado con registro inactivo | No aplica en la v1 (no hay usuarios inactivos). Si se agrega en el futuro: ofrecer reactivar (regla por defecto del estándar) |
| Celular único | No aplica: el sistema no guarda celular |
| Retención de `log_accesos` | 12 meses; depuración automática con cron de Hostinger (etapa 9) |
| Auditoría de cambios | No se implementa (excepción ADR-012) |
| Zona horaria | `-05:00` en la conexión (`SET time_zone`) y en las fechas de la API |

## 5. Diseño de la API

Sigue el estándar de APIs REST de Shonna Tech (ADR-011). El detalle por endpoint (cuerpo, límites, respuestas y errores) está en **`api.md`**, y hay una colección de pruebas en **`api.http`**.

**Éxito:**
```json
{ "ok": true, "mensaje": "Tarea creada.", "datos": { "id": "3f2b9c1e-…", "titulo": "Pagar arriendo" } }
```
**Lista (siempre paginada):**
```json
{ "ok": true, "datos": [ … ], "meta": { "pagina": 1, "por_pagina": 20, "total": 35, "total_paginas": 2 } }
```
**Error de validación:**
```json
{ "ok": false, "mensaje": "Revisa los datos marcados.", "errores": { "titulo": "El título es obligatorio." } }
```
**Otro error:**
```json
{ "ok": false, "mensaje": "No encontramos esa tarea." }
```

| Método | Ruta | Body | Éxito | Errores |
|---|---|---|---|---|
| POST | `/api/v1/auth/registro` | `{nombre, correo, password}` | 201 usuario | 400, 409, 429 |
| POST | `/api/v1/auth/login` | `{correo, password}` | 200 usuario + cookie `token` | 400, 401, 429 |
| POST | `/api/v1/auth/logout` | — | 200 | 401 |
| GET | `/api/v1/auth/me` | — | 200 usuario | 401 |
| GET | `/api/v1/tareas?completada=&buscar=&orden=&dir=&pagina=&por_pagina=` | — | 200 lista + `meta` | 400, 401 |
| GET | `/api/v1/tareas/{uuid}` | — | 200 tarea | 401, 404 |
| POST | `/api/v1/tareas` | `{titulo, descripcion?, prioridad?, fecha_inicio?, fecha_fin_estimada?}` | 201 tarea | 400, 401, 403, 413, 415 |
| PATCH | `/api/v1/tareas/{uuid}` | Cualquiera de `{titulo, descripcion, prioridad, fecha_inicio, fecha_fin_estimada, completada}` | 200 tarea | 400, 401, 403, 404, 415 |
| DELETE | `/api/v1/tareas/{uuid}` | — | 200 (inactiva la tarea) | 401, 403, 404 |
| GET | `/api/v1/salud` | — | 200 `{estado:"en_linea", version}` | 503 |

- **Regla de propiedad y de estado:** toda consulta de tareas incluye `WHERE uuid = ? AND usuario_id = ? AND estado = 'activo'`. Así, la tarea de otro usuario, la inactiva y la inexistente responden igual: 404 con el mismo mensaje. Por eso la API nunca responde 403 en esta versión.
- **Campos permitidos en la salida:** `id` (es el uuid), `titulo`, `descripcion`, `prioridad`, `fecha_inicio`, `fecha_fin_estimada`, `completada`, `completada_en`, `vencida` (calculado), `creado_en`, `actualizado_en`. Nunca salen el id interno, `usuario_id` ni `estado`.
- **Campos aceptados en la entrada:** solo los de la tabla anterior; el resto se ignora. El cliente nunca envía `estado`, `usuario_id`, `id` ni `completada_en`.
- **Todas las rutas** responden 405 (con la cabecera `Allow`) si el método no está permitido, y 404 en JSON si la ruta no existe. 403 aparece en la etapa 7 con el token CSRF (ADR-014).
- **Buscar y ordenar (RF-25, RF-26):** `buscar` se envía a SQL **siempre como parámetro** (`titulo LIKE ? OR descripcion LIKE ?`, con `%` y `_` escapados para que se busquen como texto). `orden` y `dir` no pueden ir como parámetro `?` (SQL no lo permite en `ORDER BY`), así que el validador solo acepta valores de una **lista blanca** y el modelo los traduce con un mapa fijo: `titulo` → `titulo`, `prioridad` → `FIELD(prioridad, 'baja', 'media', 'alta')`, `fecha_fin_estimada` → `fecha_fin_estimada IS NULL, fecha_fin_estimada`. Nunca se pega texto del cliente en la consulta. Después de la columna elegida se aplica el orden de RF-18 para los empates.
- **Hasta la etapa 7** no hay sesión: las rutas usan un usuario fijo de desarrollo (`USUARIO_DEMO_ID = 1`) para que la regla de propiedad exista desde la etapa 2.

## 6. Seguridad

| Amenaza | Medida |
|---|---|
| Robo de contraseñas | `bcrypt` con costo 12 |
| Inyección SQL | Solo `pool.execute(sql, [params])`; nunca concatenar strings |
| XSS / robo del token | JWT en cookie `httpOnly`; el texto del usuario se muestra con `x-text` (no `x-html`) |
| CSRF | Cookie `sameSite: 'strict'` + API solo JSON (415 a otros formatos) + **token CSRF** firmado en la cabecera `X-CSRF-Token` en `POST`/`PATCH`/`DELETE` (ADR-014, etapa 7). El token cubre el caso de subdominios hermanos, que `SameSite` no protege. Sin token válido → 403 y `acceso_denegado` en `log_accesos`. **Implementado:** formato `<aleatorio>.<HMAC-SHA256(uuid + aleatorio, CSRF_SECRET)>`, así el token de otra cuenta no sirve; comparación en tiempo constante (`timingSafeEqual`); se entrega al iniciar sesión, `GET /auth/me` lo repone si falta y el logout lo borra |
| Fuerza bruta | `express-rate-limit` (`middlewares/limitar-intentos.js`, decidido por Eduar el 2026-12-19): **login, 5 intentos fallidos cada 15 minutos por IP + correo** (los exitosos no cuentan); **registro, 5 cuentas creadas por hora por IP** (los errores de validación no cuentan). Al superarlo: 429 "Demasiados intentos. Espera N minutos…" con `Retry-After` y cabeceras `RateLimit` estándar. El primer bloqueo de cada ventana se registra en `log_accesos` como `cuenta_bloqueada`. Los contadores están en memoria: la app corre en un solo proceso |
| Cuerpos enormes | `express.json({ limit: "1mb" })`: más grande responde 413 (aplicado en la etapa 2, con mensaje JSON desde la etapa 3) |
| Huella del servidor | `app.disable("x-powered-by")` (etapa 3); el resto de cabeceras con `helmet` (etapa 5B) |
| Datos inválidos | Validación en el servidor con lista blanca de campos y rechazo, no "limpieza" (estándar de backend §1, etapa 3) |
| Identificadores adivinables | Las URL usan `uuid`, no el id consecutivo (ADR-011); igual se verifica la propiedad |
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

**Decidido (2026-12-15): opción A → [ADR-015](decisiones/ADR-015-alpine-csp-y-csp-estricta.md).** Probado con el código real: la lista funciona con la CSP activa y sin bloqueos en la consola.

## 7. Configuración (variables de entorno)

`.env.example` (las de JWT y CSRF se activan en la etapa 7):
```
NODE_ENV=development
PORT=3000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=task_manager
DB_PASSWORD=
DB_NAME=task_manager
JWT_SECRET=cambiar_por_una_cadena_larga_y_aleatoria
JWT_EXPIRES_IN=2h
CSRF_SECRET=otra_cadena_larga_y_aleatoria_distinta_al_jwt
```

- `src/config/env.js` carga `.env` con `process.loadEnvFile()` (ADR-018; si no hay archivo, usa las variables del sistema), las valida y detiene la app con un mensaje claro si falta alguna obligatoria (`DB_USER`, `DB_NAME`). Valores por defecto: `DB_HOST=127.0.0.1`, `DB_PORT=3306`.
- **Usuario de la base con permisos mínimos** (estándar de seguridad): la app nunca se conecta con `root` (`env.js` lo rechaza). En local, `database/usuario-app.sql` crea `task_manager@localhost` con `SELECT, INSERT, UPDATE` sobre `task_manager` (sin `DELETE`: la eliminación es lógica, ADR-010; sin `CREATE`/`ALTER`/`DROP`: la estructura la crea un administrador con `schema.sql`) y además `DELETE` sobre `task_manager_test` para vaciar tablas en las pruebas. La copia con la contraseña real se hace como `*.local.sql`, que Git ignora. En Hostinger la base y su usuario se crean en hPanel.
- La cookie `token` debe durar lo mismo que el JWT (`maxAge` calculado a partir de `JWT_EXPIRES_IN`). Si la cookie durara más, el navegador enviaría un token ya vencido; si durara menos, la sesión se cerraría antes de tiempo.

## 8. Manejo de errores

- Express 5 captura automáticamente los errores de funciones `async` en rutas y los envía al middleware de errores (en Express 4 había que hacerlo a mano).
- `no-encontrado.js` responde 404 en formato JSON a rutas de API inexistentes (405 si la ruta existe pero el método no); las rutas web inexistentes muestran `public/errores/404.html` con estado 404 (`paginas-error.js`, después de `express.static` y de la API). Un error 500 en una ruta web muestra `public/errores/500.html`, sin detalles técnicos; en la API sigue siendo JSON. Excepción (ADR-016): una ruta de la API que no existe, pedida por el navegador (`Accept: text/html`), muestra la página 404.
- `manejar-errores.js` traduce errores conocidos (JSON mal formado → 400, cuerpo mayor a 1 MB → 413, duplicado `ER_DUP_ENTRY` → 409) y el resto a 500, siempre con `responderError`. El detalle técnico va solo al log del servidor.
- **Modo mantenimiento (etapa 9):** con `MANTENIMIENTO=true`, `mantenimiento.js` (después de helmet y compression, antes que todo lo demás) responde 503 a todo: la página `errores/503.html` a las personas y JSON "Estamos mejorando el sistema. Vuelve en unos minutos." a la API, con `Retry-After: 600` y `Cache-Control: no-store`. Solo deja pasar `/css`, `/img` y `/fonts`, que usa la propia página. Se activa en las variables de la Web App y reiniciando (§12.2).
- **Base de datos no disponible (etapa 6):** si MySQL está apagado, rechaza la contraseña o la base no existe (`ECONNREFUSED`, `ETIMEDOUT`, `ER_ACCESS_DENIED_ERROR`, `ER_BAD_DB_ERROR`…), la API responde **503** "El servicio no está disponible en este momento…" y el detalle va al log; `GET /api/v1/salud` hace `SELECT 1` y también responde 503. Al arrancar, `server.js` revisa la base (`revisarBase()` en `config/db.js`) y escribe en la consola qué corregir; no se detiene, porque el pool se conecta solo cuando MySQL vuelve.
- **Implementado en la etapa 3:** `exigirJson` (415), `noEncontrado` (404 y 405 con la cabecera `Allow`) y `manejarErrores` (400 por JSON mal formado, 413, 415 por codificación y 500 genérico). El 500 guarda el detalle con `registrarError` en `storage/logs/errores-AAAA-MM-DD.log` (una línea JSON con fecha, método, ruta, mensaje y stack; **nunca el cuerpo de la petición**, que podría traer contraseñas) y lo muestra en la consola solo en desarrollo.
- `server.js` maneja el error de `app.listen` (p. ej. `EADDRINUSE`, puerto ocupado). En Express 5, `app.listen(puerto, fn)` llama a `fn` **también cuando falla** y le pasa el error como primer argumento. Si no se revisa, se imprime un falso "Servidor funcionando" y el proceso termina en silencio (fue la causa del problema del 2026-12-01). **Implementado en la etapa 1:** muestra el motivo y termina con código 1.
- En el frontend, `api.js` convierte cualquier respuesta de error en un mensaje para el toast. **Etapa 7:** un 401 lleva a `errores/401.html` ("Tu sesión expiró" + "Iniciar sesión"); un 403 pide `GET /auth/me` (que repone el token CSRF) y reintenta una vez; si vuelve a fallar, lleva a `errores/403.html`. El login y el registro no siguen esta regla: su 401 o 409 se muestra en el formulario.
- **Páginas privadas (etapa 7, `paginas-privadas.js`):** se revisan en el servidor antes de entregar el HTML, con `Cache-Control: no-store`. `/` sin cookie → 303 a `login.html`; con un token vencido o alterado → se borra la cookie y se responde la página 401 con estado 401.

## 9. Estrategia de pruebas

| Nivel | Herramienta | Qué se prueba |
|---|---|---|
| Manual | `docs/api.http` (extensión REST Client de VS Code), Thunder Client o curl | Cada endpoint mientras se desarrolla |
| Integración | `node:test` + `supertest` | Registro, login, CRUD, propiedad de tareas, validaciones (criterios de aceptación de `02-srs.md`) |
| Navegador | Pruebas manuales guiadas | Flujos completos de la interfaz frente a los mockups |
| Accesibilidad | Checklist de la guía de diseño + Lighthouse (Chrome) | Contraste, teclado, foco, etiquetas |

- Base de datos de pruebas separada: `task_manager_test`.
- Script: `"test": "node --test --test-concurrency=1"`. Sin argumentos de archivos, Node busca solo los `*.test.js` (e ignora `node_modules`). **No usar `node --test tests/`**: desde Node 21 los argumentos son patrones de archivos y una carpeta no se acepta (comprobado en Node 24.21: la prueba falla).
- **Uno tras otro (`--test-concurrency=1`):** Node corre cada archivo en su propio proceso y, por defecto, varios a la vez. Como todos usan la misma base y cada uno la vacía al empezar, en paralelo se borraban datos entre sí (comprobado: 14 fallos). En serie la suite tarda unos 20 s.
- **`tests/ayudas/preparar.js`** (el `bootstrap.php` de PHPUnit): pone `DB_NAME=task_manager_test` y `NODE_ENV=test` **antes** de cargar la app (con `import()` dinámico), así el `.env` no puede llevar las pruebas a la base real; `limpiarBase()` comprueba `SELECT DATABASE()` antes de borrar. Crea los usuarios directo en la base (hash de costo 4) para no gastar el límite de registros, y `entrar()` devuelve un cliente que guarda las cookies y envía `X-CSRF-Token`, como `api.js`.
- **El límite de intentos** se prueba en su propio archivo: el contador vive en la memoria del proceso y así empieza en cero.
- **Requisitos para correrlas:** el `.env` local (la contraseña de la base y los secretos) y la base `task_manager_test` con sus tablas (README). No tocan `task_manager`.
- **El navegador** (RF-30 a RF-34, RF-36) sigue con pruebas guiadas: no forma parte de `npm test`.

## 10. Scripts de npm (`package.json`)

```json
{
  "type": "module",
  "main": "src/server.js",
  "scripts": {
    "dev": "node --watch-path=src src/server.js",
    "start": "node src/server.js",
    "test": "node --test --test-concurrency=1"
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
3. Configurar el comando de inicio (`npm start`) y las variables de entorno de producción (`NODE_ENV=production`, datos de BD, `JWT_SECRET` y `CSRF_SECRET` nuevos, `MANTENIMIENTO=false`).
   - **Para una actualización con cambios en la base:** poner `MANTENIMIENTO=true` y reiniciar la app; aplicar los cambios; volver a `false` y reiniciar.
4. Verificar que la app activa `trust proxy` en producción.
5. Asignar dominio o subdominio (p. ej. `tareas.shonnatech.com`, por confirmar) y activar SSL.
6. Verificar `GET /api/v1/salud` y el flujo completo en el navegador.
7. Programar el cron de depuración de `log_accesos` (más de 12 meses, §4.4).
8. Registrar la subida en `despliegues.md` y crear la etiqueta Git de la versión.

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
| [ADR-010](decisiones/ADR-010-eliminacion-logica-de-tareas.md) | Eliminación lógica de tareas, sin restaurar en la v1 | Aceptada (2026-12-09) |
| [ADR-011](decisiones/ADR-011-api-segun-estandar-shonna.md) | La API sigue el estándar de APIs REST de Shonna Tech | Aceptada (2026-12-09) |
| [ADR-012](decisiones/ADR-012-solo-registro-de-accesos.md) | Registro de accesos sí, auditoría de cambios no (excepción) | Aceptada (2026-12-09) |
| [ADR-013](decisiones/ADR-013-fechas-de-la-tarea.md) | Fecha de inicio obligatoria, fecha fin estimada y fecha real de cierre | Aceptada (2026-12-09) |
| [ADR-014](decisiones/ADR-014-token-csrf.md) | Token CSRF además de la cookie SameSite=Strict | Aceptada (2026-12-09), se implementa en la etapa 7 |
| [ADR-015](decisiones/ADR-015-alpine-csp-y-csp-estricta.md) | Alpine versión CSP con una CSP estricta (sin `'unsafe-eval'` ni estilos en línea) | Aceptada (2026-12-15) |
| [ADR-016](decisiones/ADR-016-pagina-404-para-navegadores-en-la-api.md) | Página 404 para personas en rutas de la API que no existen (negociación por `Accept`) | Aceptada (2026-12-17) |
| [ADR-017](decisiones/ADR-017-service-worker-pagina-sin-conexion.md) | Service Worker "red primero" para la página "Sin conexión" | Aceptada (2026-12-17) |
| [ADR-018](decisiones/ADR-018-loadenvfile-en-lugar-de-dotenv.md) | `process.loadEnvFile()` de Node en lugar de `dotenv` | Aceptada (2026-12-19) |

## 14. Trazabilidad

| RF | Módulo | Tablas | Rutas / endpoints |
|---|---|---|---|
| RF-01 a RF-03 | AUTH | usuarios | POST `/api/v1/auth/registro` |
| RF-04 a RF-06 | AUTH | usuarios, log_accesos | POST `/api/v1/auth/login` |
| RF-07 | AUTH | log_accesos | POST `/api/v1/auth/logout` |
| RF-08 | AUTH | usuarios | GET `/api/v1/auth/me` |
| RF-10 | TAREAS | tareas | POST `/api/v1/tareas` |
| RF-11, RF-12, RF-18, RF-19, RF-25, RF-26 | TAREAS | tareas | GET `/api/v1/tareas?completada=&buscar=&orden=&dir=&pagina=&por_pagina=` |
| RF-13 | TAREAS | tareas | GET `/api/v1/tareas/{uuid}` |
| RF-14, RF-15 | TAREAS | tareas | PATCH `/api/v1/tareas/{uuid}` |
| RF-16 | TAREAS | tareas (`estado`) | DELETE `/api/v1/tareas/{uuid}` |
| RF-17 | TAREAS | tareas | Todas las rutas con `{uuid}` (`WHERE uuid = ? AND usuario_id = ? AND estado = 'activo'`) |
| RF-20 a RF-24 | VAL | — | POST y PATCH `/api/v1/tareas`, POST `/api/v1/auth/*` (`validators/`) |
| RNF-19 | AUTH | log_accesos | Login, logout, middleware `autenticar` |
| RF-30 | UI | — | `login.html`, `registro.html` |
| RF-31 a RF-34, RF-36 | UI | — | `index.html` + `js/componentes/` |
| RF-35 | UI | — | `js/api.js` (401 → `login.html`) |

## 15. Preguntas abiertas

| ID | Pregunta | Opciones | Afecta |
|---|---|---|---|
| ~~PA-02~~ | ~~Formato de la API~~ | **Resuelta (2026-12-09):** estándar de APIs completo → ADR-011 | §5 |
| PA-05 | ¿La Web App de Hostinger ofrece Node.js 24? | — | §12.2, R-06 |
| ~~PA-13~~ | ~~Token CSRF~~ → **Resuelta (2026-12-09):** sí, token firmado (ADR-014). Texto original: **Token CSRF.** El estándar de APIs §6 pide un token CSRF en las peticiones que modifican datos cuando la sesión va en una cookie. El SDD confía en `SameSite=Strict` + API solo JSON, que ya bloquea CSRF en los navegadores actuales. ¿Se agrega el token? | **A.** Agregar el token CSRF (cumple el estándar; un poco más de código en `api.js` y un middleware). **B.** Solo `SameSite=Strict` y registrar la excepción como ADR | §6, etapa 7 |

PA-01 y PA-04 (resueltas → ADR-010 y ADR-012) están en `02-srs.md` §9.
