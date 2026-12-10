# SRS — Especificación de Requisitos de Software — task-manager-web

**Versión:** 1.1
**Fecha:** 5 de diciembre de 2026
**Autor:** Eduar Corrales
**Referencia:** Estructura basada en IEEE 830 / ISO/IEC/IEEE 29148, simplificada.

---

## 1. Introducción

### 1.1 Propósito
Este documento define qué debe hacer `task-manager-web`. Sirve como guía para el desarrollo y como criterio para verificar que el sistema está completo.

### 1.2 Alcance
Aplicación web de gestión de tareas personales con autenticación de usuarios, API REST JSON en Node.js/Express, base de datos MySQL y frontend en HTML + CSS + Alpine.js, que consume la API con Fetch (sin frameworks que requieran compilación). Ver detalle en `02-ambito.md`.

### 1.3 Definiciones
| Término | Significado |
|---|---|
| Tarea | Actividad registrada por un usuario, con título, descripción, prioridad, fecha límite y estado |
| API REST | Interfaz HTTP que intercambia datos en JSON |
| CRUD | Crear, Leer, Actualizar, Eliminar |
| JWT | JSON Web Token, credencial firmada para identificar la sesión |
| Middleware | Función de Express que se ejecuta entre la petición y la respuesta |
| Alpine.js | Librería ligera de JavaScript para dar interactividad al HTML mediante atributos (`x-data`, `x-for`, `x-model`) |
| Design tokens | Valores de diseño (colores, tamaños, espacios) definidos como variables CSS |

## 2. Descripción general

### 2.1 Perspectiva del producto
Sistema independiente. Un único servidor Node.js atiende la API (`/api/...`) y entrega los archivos del frontend (`/`).

### 2.2 Usuarios
| Tipo | Descripción |
|---|---|
| Visitante | No autenticado. Solo puede registrarse o iniciar sesión |
| Usuario registrado | Gestiona únicamente sus propias tareas |

### 2.3 Entorno de operación
- Servidor: Node.js 24.x, Express 5.x.
- Base de datos: MySQL 8 / MariaDB 10+.
- Cliente: navegadores modernos (Chrome, Edge, Firefox), escritorio y móvil. HTML + CSS + Alpine.js 3.x.
- Desarrollo: Windows + Git Bash. Producción: Hostinger (Web App Node.js).

## 3. Requisitos funcionales

### 3.1 Autenticación (módulo AUTH)

| ID | Requisito | Prioridad |
|---|---|---|
| RF-01 | El sistema debe permitir registrarse con nombre, correo y contraseña | Alta |
| RF-02 | El correo debe ser único; si ya existe se responde con error 409 | Alta |
| RF-03 | La contraseña debe tener mínimo 8 caracteres | Alta |
| RF-04 | El sistema debe permitir iniciar sesión con correo y contraseña | Alta |
| RF-05 | Si las credenciales son incorrectas se responde 401 con un mensaje genérico (sin revelar cuál dato falló) | Alta |
| RF-06 | Al iniciar sesión se crea una sesión mediante JWT en cookie httpOnly | Alta |
| RF-07 | El sistema debe permitir cerrar sesión eliminando la cookie | Alta |
| RF-08 | El sistema debe permitir consultar el usuario autenticado actual | Media |

### 3.2 Gestión de tareas (módulo TAREAS)

| ID | Requisito | Prioridad |
|---|---|---|
| RF-10 | El usuario autenticado puede crear una tarea con título (obligatorio), descripción, prioridad y fecha límite (opcionales) | Alta |
| RF-11 | El usuario puede listar sus tareas | Alta |
| RF-12 | El usuario puede filtrar sus tareas por estado (pendiente / completada) | Media |
| RF-13 | El usuario puede ver el detalle de una tarea suya | Alta |
| RF-14 | El usuario puede editar título, descripción, prioridad y fecha límite de una tarea suya | Alta |
| RF-15 | El usuario puede marcar una tarea como completada o pendiente | Alta |
| RF-16 | El usuario puede eliminar una tarea suya | Alta |
| RF-17 | Si la tarea no existe o pertenece a otro usuario se responde 404 | Alta |
| RF-18 | Las tareas se listan ordenadas: pendientes primero, luego por fecha límite | Baja |

### 3.3 Validaciones (módulo VAL)

| ID | Requisito | Prioridad |
|---|---|---|
| RF-20 | El título es obligatorio, de 1 a 150 caracteres | Alta |
| RF-21 | La descripción admite máximo 1000 caracteres | Media |
| RF-22 | La prioridad solo admite: `baja`, `media`, `alta` (por defecto `media`) | Alta |
| RF-23 | La fecha límite, si se envía, debe tener formato `AAAA-MM-DD` | Media |
| RF-24 | Ante datos inválidos se responde 400 indicando los campos con error | Alta |

### 3.4 Interfaz web (módulo UI)

| ID | Requisito | Prioridad |
|---|---|---|
| RF-30 | Pantallas de registro e inicio de sesión | Alta |
| RF-31 | Pantalla principal con la lista de tareas y un formulario para crear | Alta |
| RF-32 | Acciones visibles por tarea: editar, completar/reabrir, eliminar (con confirmación) | Alta |
| RF-33 | Filtro visible por estado | Media |
| RF-34 | Mensajes claros de éxito y de error | Alta |
| RF-35 | Un visitante no autenticado que entra a la pantalla principal es redirigido al inicio de sesión | Alta |

## 4. Requisitos no funcionales

| ID | Categoría | Requisito |
|---|---|---|
| RNF-01 | Seguridad | Las contraseñas se almacenan con hash `bcrypt` (nunca en texto plano) |
| RNF-02 | Seguridad | Todas las consultas a la BD usan sentencias preparadas (prevención de inyección SQL) |
| RNF-03 | Seguridad | Credenciales y secretos solo en variables de entorno; `.env` nunca se sube a GitHub |
| RNF-04 | Seguridad | Cookie de sesión con `httpOnly`, `sameSite` y `secure` en producción |
| RNF-05 | Seguridad | En producción se usa HTTPS |
| RNF-06 | Seguridad | Límite de intentos en login para reducir ataques de fuerza bruta |
| RNF-07 | Seguridad | Los errores internos no exponen detalles técnicos (stack trace) al cliente en producción |
| RNF-08 | Rendimiento | Las operaciones CRUD responden en menos de 500 ms en condiciones normales |
| RNF-09 | Usabilidad | La interfaz funciona en pantallas desde 360 px de ancho |
| RNF-10 | Accesibilidad | Los estados y mensajes no se comunican solo con color: llevan texto o icono |
| RNF-11 | Mantenibilidad | Código organizado en MVC, con nombres descriptivos y en español coherente |
| RNF-12 | Portabilidad | La app se configura solo con variables de entorno (puerto, BD, secreto) y corre igual en local y producción |
| RNF-13 | Calidad | Pruebas automáticas que cubren los endpoints principales (`npm test`) |
| RNF-14 | Versionado | Repositorio público en GitHub con commits por etapa y README de instalación |
| RNF-15 | Diseño | La interfaz sigue `05-guia-de-diseno.md` y usa sus design tokens; no se escriben colores ni medidas sueltas en el CSS |
| RNF-16 | Accesibilidad | La interfaz cumple el checklist WCAG 2.2 AA de la guía de diseño (contraste, teclado, foco visible, etiquetas) |
| RNF-17 | Seguridad | La política de seguridad de contenido (CSP) de `helmet` se mantiene activa y es compatible con Alpine.js |

## 5. Interfaces externas

### 5.1 API REST (resumen)
| Método | Ruta | Descripción | Auth |
|---|---|---|---|
| POST | `/api/auth/registro` | Registrar usuario | No |
| POST | `/api/auth/login` | Iniciar sesión | No |
| POST | `/api/auth/logout` | Cerrar sesión | Sí |
| GET | `/api/auth/me` | Usuario actual | Sí |
| GET | `/api/tareas?estado=` | Listar tareas | Sí |
| GET | `/api/tareas/:id` | Detalle | Sí |
| POST | `/api/tareas` | Crear | Sí |
| PUT | `/api/tareas/:id` | Editar | Sí |
| PATCH | `/api/tareas/:id/estado` | Completar / reabrir | Sí |
| DELETE | `/api/tareas/:id` | Eliminar | Sí |
| GET | `/api/salud` | Verificar que el servidor y la BD responden | No |

El detalle de cada endpoint está en `04-SDD.md`.

### 5.2 Interfaz de usuario
Las pantallas, colores, tipografía y componentes están definidos en `05-guia-de-diseno.md` (pantallas P-01 a P-08).

## 6. Matriz de trazabilidad (requisito → etapa del plan)

| Requisitos | Etapa |
|---|---|
| RF-10 a RF-18 (en memoria) | 2 |
| RF-20 a RF-24, RNF-07 | 3 |
| RNF-11 | 4 |
| RNF-15, RNF-16 (diseño y mockups) | 5A |
| RF-30 a RF-34, RNF-09, RNF-10, RNF-15 a RNF-17 (construcción) | 5B |
| RNF-02, RNF-03, RNF-12 (persistencia) | 6 |
| RF-01 a RF-08, RF-35, RNF-01, RNF-04, RNF-06 | 7 |
| RNF-13 | 8 |
| RNF-05, despliegue | 9 |
| RNF-14 | 1 y 10 |
