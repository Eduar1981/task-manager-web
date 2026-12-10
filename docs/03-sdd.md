# SDD — Documento de Diseño de Software — task-manager-web

**Versión:** 1.1
**Fecha:** 5 de diciembre de 2026
**Autor:** Eduar Corrales
**Relacionado con:** `03-SRS.md` (qué hace el sistema) y `05-guia-de-diseno.md` (cómo se ve). Este documento define **cómo** se construye.

---

## 1. Stack tecnológico

| Capa | Tecnología | Motivo |
|---|---|---|
| Entorno de ejecución | Node.js 24.x | Objetivo del aprendizaje |
| Framework HTTP | Express 5.x | Estándar de facto, mínimo y fácil de entender |
| Módulos | ES Modules (`"type": "module"`, `import/export`) | Sintaxis moderna, igual a la del navegador |
| Base de datos | MySQL / MariaDB | Ya se domina; disponible en XAMPP y en Hostinger |
| Driver BD | `mysql2/promise` | Soporta async/await y consultas preparadas |
| Contraseñas | `bcrypt` | Hash seguro |
| Sesión | `jsonwebtoken` + `cookie-parser` | JWT en cookie httpOnly |
| Seguridad HTTP | `helmet`, `express-rate-limit` | Cabeceras seguras y límite de intentos |
| Configuración | `dotenv` | Variables de entorno idénticas en local y producción |
| Frontend | HTML + CSS (design tokens) + **Alpine.js 3** + Fetch | API JSON intacta; se practica Fetch/async-await; Alpine evita manipular el DOM a mano; herramienta ya conocida |
| Iconos y fuente | Lucide (SVG) + Inter (`.woff2` local) | Definidos en la guía de diseño |
| Pruebas | `node:test` (integrado en Node) + `supertest` | Sin instalar frameworks de pruebas pesados |
| Desarrollo | `node --watch` | Reinicio automático sin instalar nodemon |
| Versionado | Git + GitHub (repo público) | Portafolio y despliegue |
| Producción | Hostinger (Web App Node.js) | Cuenta de hosting existente; plan confirmado |

## 2. Arquitectura

### 2.1 Vista general

```
Navegador (HTML + CSS + Alpine.js + Fetch)
        │  HTTP/JSON
        ▼
┌─────────────────────────────────────────┐
│ Node.js + Express (un solo proceso)     │
│                                         │
│  express.static  → /public (frontend)   │
│  /api/*          → middlewares          │
│                     → rutas             │
│                       → controladores   │
│                         → modelos       │
└─────────────────────────────────────────┘
        │  SQL (consultas preparadas)
        ▼
MySQL / MariaDB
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
- La lógica va en archivos `.js` registrados con `Alpine.data()`, **no** en expresiones largas dentro del HTML. Esto mantiene el código ordenado y es compatible con la versión CSP de Alpine.
- El texto que viene del usuario se muestra con `x-text` (que usa `textContent`). **No se usa `x-html`.**

## 3. Estructura de carpetas

```
task-manager-web/
├── public/                  # Frontend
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
│   ├── app.js               # Crea y configura la app Express (sin listen)
│   ├── server.js            # Arranca el servidor (listen) — punto de entrada
│   ├── config/
│   │   ├── env.js           # Lee y valida variables de entorno
│   │   └── db.js            # Pool de conexiones mysql2
│   ├── routes/
│   │   ├── index.js
│   │   ├── auth.routes.js
│   │   └── tareas.routes.js
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   └── tareas.controller.js
│   ├── models/
│   │   ├── usuario.model.js
│   │   └── tarea.model.js
│   ├── middlewares/
│   │   ├── autenticar.js
│   │   ├── validar.js
│   │   ├── noEncontrado.js
│   │   └── manejarErrores.js
│   └── validators/
│       ├── auth.validator.js
│       └── tarea.validator.js
├── database/
│   └── schema.sql           # Creación de tablas
├── tests/
│   ├── auth.test.js
│   └── tareas.test.js
├── .env                     # NO se sube (en .gitignore)
├── .env.example             # Plantilla sin secretos (sí se sube)
├── .gitignore
├── package.json
└── README.md
```

Separar `app.js` (configuración) de `server.js` (arranque) permite que las pruebas usen la app sin abrir un puerto.

## 4. Modelo de datos

### 4.1 Diagrama entidad-relación

```
usuarios (1) ──────< (N) tareas
```

### 4.2 Tablas

**usuarios**
| Campo | Tipo | Restricciones |
|---|---|---|
| id | INT UNSIGNED | PK, AUTO_INCREMENT |
| nombre | VARCHAR(100) | NOT NULL |
| correo | VARCHAR(150) | NOT NULL, UNIQUE |
| password_hash | VARCHAR(255) | NOT NULL |
| creado_en | DATETIME | NOT NULL, DEFAULT CURRENT_TIMESTAMP |

**tareas**
| Campo | Tipo | Restricciones |
|---|---|---|
| id | INT UNSIGNED | PK, AUTO_INCREMENT |
| usuario_id | INT UNSIGNED | NOT NULL, FK → usuarios.id ON DELETE CASCADE |
| titulo | VARCHAR(150) | NOT NULL |
| descripcion | TEXT | NULL |
| prioridad | ENUM('baja','media','alta') | NOT NULL, DEFAULT 'media' |
| fecha_limite | DATE | NULL |
| completada | TINYINT(1) | NOT NULL, DEFAULT 0 |
| creado_en | DATETIME | NOT NULL, DEFAULT CURRENT_TIMESTAMP |
| actualizado_en | DATETIME | NOT NULL, DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP |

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

> En las etapas 2 a 5 los datos viven en un arreglo en memoria con la misma forma que la tabla `tareas`. En la etapa 6 se reemplaza solo el modelo: rutas y controladores no cambian. Esa es una de las lecciones de MVC.

## 5. Diseño de la API

**Formato de respuesta de éxito:** el recurso o lista en JSON.
**Formato de error (siempre igual):**
```json
{ "error": { "mensaje": "Datos inválidos", "detalles": { "titulo": "Es obligatorio" } } }
```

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

**Regla de propiedad:** todas las consultas de tareas incluyen `WHERE id = ? AND usuario_id = ?`. Así, la tarea de otro usuario simplemente "no existe" (404).

## 6. Seguridad

| Amenaza | Medida |
|---|---|
| Robo de contraseñas | `bcrypt` con costo 12 |
| Inyección SQL | Solo `pool.execute(sql, [params])`; nunca concatenar strings |
| XSS / robo del token | JWT en cookie `httpOnly`; el texto del usuario se muestra con `x-text` (no `x-html`) |
| CSRF | Cookie `sameSite: 'strict'` y API solo JSON |
| Fuerza bruta | `express-rate-limit` en `/api/auth/login` |
| Cabeceras inseguras | `helmet()` con su CSP activa |
| Scripts externos | Alpine, fuentes e iconos alojados localmente; la CSP solo permite `'self'` |
| Filtración de secretos | `.env` en `.gitignore`; `.env.example` sin valores reales |
| Exposición de errores | `manejarErrores` oculta el stack si `NODE_ENV=production` |

### 6.1 Alpine.js y la CSP de `helmet`

La versión estándar de Alpine evalúa las expresiones de los atributos con `new Function()`. La CSP por defecto de `helmet` no incluye `'unsafe-eval'`, así que **la bloquea**.

| Opción | Cómo | Ventaja | Desventaja |
|---|---|---|---|
| **A (recomendada)** | Usar la versión CSP de Alpine (`@alpinejs/csp`) | Mantiene la CSP estricta | En el HTML solo se pueden usar referencias a propiedades y métodos del componente; la lógica va en archivos `.js` (que ya es la regla de la sección 2.4) |
| B | Agregar `'unsafe-eval'` a `script-src` | Se puede escribir cualquier expresión en el HTML | Debilita la protección contra XSS |

Decisión final en la etapa 5B, probando con el código real.

## 7. Configuración (variables de entorno)

`.env.example`:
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

`src/config/env.js` lee estas variables y detiene la app con un mensaje claro si falta alguna obligatoria.

## 8. Manejo de errores

- Express 5 captura automáticamente los errores de funciones `async` en rutas y los envía al middleware de errores (en Express 4 había que hacerlo a mano).
- `noEncontrado.js` responde 404 a rutas de API inexistentes; las rutas web inexistentes muestran `404.html`.
- `manejarErrores.js` traduce errores conocidos (validación → 400, duplicado `ER_DUP_ENTRY` → 409) y el resto a 500.
- `server.js` maneja el error de `app.listen` (p. ej. `EADDRINUSE`, puerto ocupado) mostrando un mensaje claro en lugar de un falso "Servidor funcionando".
- En el frontend, `api.js` convierte cualquier respuesta de error en un mensaje para el toast; un 401 redirige a `login.html`.

## 9. Estrategia de pruebas

| Nivel | Herramienta | Qué se prueba |
|---|---|---|
| Manual | Thunder Client / Postman / curl | Cada endpoint mientras se desarrolla |
| Integración | `node:test` + `supertest` | Registro, login, CRUD, propiedad de tareas, validaciones |
| Navegador | Pruebas manuales guiadas | Flujos completos de la interfaz frente a los mockups |
| Accesibilidad | Checklist de la guía de diseño + Lighthouse (Chrome) | Contraste, teclado, foco, etiquetas |

- Base de datos de pruebas separada: `task_manager_test`.
- Script: `"test": "node --test tests/"`.

## 10. Scripts de npm (`package.json`)

```json
{
  "type": "module",
  "scripts": {
    "dev": "node --watch src/server.js",
    "start": "node src/server.js",
    "test": "node --test tests/"
  }
}
```

## 11. Flujo de trabajo con Git y GitHub

- Rama `main` siempre estable.
- Un commit (o varios) por etapa del plan, con mensajes claros: `etapa-2: CRUD de tareas en memoria`.
- Etiquetas opcionales por etapa: `git tag etapa-2`.
- Repositorio **público**: revisar antes de cada push que no se suben `.env`, `node_modules/` ni credenciales.

`.gitignore` mínimo:
```
node_modules/
.env
*.log
.DS_Store
```

## 12. Despliegue

### 12.1 Local
1. `npm install`
2. Crear la BD en phpMyAdmin/MySQL y ejecutar `database/schema.sql`.
3. Copiar `.env.example` a `.env` y completar.
4. `npm run dev` → `http://localhost:3000`.

### 12.2 Producción (Hostinger)
El plan de Hostinger **admite Web Apps Node.js** (confirmado el 5 dic 2026). Las apps se crean desde hPanel como Web App, importando un repositorio de GitHub o subiendo los archivos.

Pasos previstos (se confirmarán en la etapa 9 contra el panel real):
1. Crear la base de datos MySQL de producción en hPanel y ejecutar `schema.sql`.
2. Crear la Web App Node.js, conectar el repo `Eduar1981/task-manager-web` y elegir la versión de Node 24.
3. Configurar el comando de inicio (`npm start`) y las variables de entorno de producción (`NODE_ENV=production`, datos de BD, `JWT_SECRET` nuevo).
4. Asignar dominio o subdominio (p. ej. `tareas.shonnatech.com`) y activar SSL.
5. Verificar `GET /api/salud` y el flujo completo en el navegador.

## 13. Decisiones de diseño registradas

| # | Decisión | Alternativa descartada | Razón |
|---|---|---|---|
| D-01 | ES Modules | CommonJS (`require`) | Sintaxis moderna y unificada con el frontend |
| D-02 | SQL directo con `mysql2` | ORM (Sequelize/Prisma) | Entender la base antes de abstraerla |
| D-03 | Frontend con HTML + CSS + Alpine.js + Fetch | JS puro / React / Vue | Alpine reduce el código del DOM sin compilación; se sigue practicando Fetch y async/await; herramienta ya conocida |
| D-04 | JWT en cookie httpOnly | JWT en localStorage | Más seguro frente a XSS |
| D-05 | `node --watch` y `node:test` | nodemon y Jest | Vienen con Node; menos dependencias |
| D-06 | Un solo servidor para API y frontend | Frontend y backend separados | Despliegue más simple en un solo servicio |
| D-07 | Sin HTMX en la versión 1 | HTMX + plantillas en el servidor | HTMX necesita que el servidor devuelva HTML; eso reemplaza la API JSON y quita la práctica de Fetch. Queda para la versión 2 como ejercicio comparativo |
| D-08 | Alpine, fuentes e iconos locales | Cargarlos desde CDN | CSP estricta (`'self'`), funciona sin internet en local y no depende de terceros |
| D-09 | Lógica de Alpine en `.js` con `Alpine.data()` | Expresiones largas en atributos HTML | Código más ordenado y compatible con la versión CSP de Alpine |
