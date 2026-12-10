# SRS — Especificación de Requisitos de Software — task-manager-web

| Versión | Fecha | Estado | Autor |
|---|---|---|---|
| 1.2 | 2026-12-09 | En revisión | Eduar Corrales — Shonna Tech |

**Referencia:** estructura basada en IEEE 830 / ISO/IEC/IEEE 29148, simplificada, y en el estándar de documentación de Shonna Tech.

## Control de versiones

| Versión | Fecha | Cambios | Requisitos afectados |
|---|---|---|---|
| 1.0 | 2026-12-05 | Versión inicial | — |
| 1.1 | 2026-12-05 | Frontend con Alpine.js + Fetch; requisitos de diseño, accesibilidad y CSP | RNF-15, RNF-16, RNF-17 |
| 1.2 | 2026-12-09 | Formato del estándar: columnas Rol y Criterios de aceptación en los RF, columna "Cómo se verifica" en los RNF, reglas del negocio (RN), matriz de roles y permisos, preguntas abiertas. Nuevo RNF-18 (cero CDN), que ya estaba decidido en el SDD (ADR-008) y la guía de diseño. Sin cambios en el texto de los requisitos existentes | RNF-18 (nuevo); RF-01 a RF-35 y RNF-01 a RNF-17 (solo formato) |

---

## 1. Introducción

### 1.1 Propósito
Este documento define qué debe hacer `task-manager-web`. Sirve como guía para el desarrollo y como criterio para verificar que el sistema está completo.

### 1.2 Alcance
Aplicación web de gestión de tareas personales con autenticación de usuarios, API REST JSON en Node.js/Express, base de datos MySQL y frontend en HTML + CSS + Alpine.js que consume la API con Fetch (sin frameworks que requieran compilación). El detalle está en `01-ambito.md`.

### 1.3 Definiciones
| Término | Significado |
|---|---|
| Tarea | Actividad registrada por un usuario, con título, descripción, prioridad, fecha límite y estado |
| API REST | Interfaz HTTP que intercambia datos en JSON |
| CRUD | Crear, Leer, Actualizar, Eliminar |
| JWT | JSON Web Token, credencial firmada que identifica la sesión |
| Middleware | Función de Express que se ejecuta entre la petición y la respuesta |
| Alpine.js | Librería ligera de JavaScript que da interactividad al HTML mediante atributos (`x-data`, `x-for`, `x-model`) |
| Design tokens | Valores de diseño (colores, tamaños, espacios) definidos como variables CSS |
| Tarea vencida | Tarea pendiente cuya fecha límite ya pasó (ver RN-05) |

## 2. Descripción general

### 2.1 Perspectiva del producto
Sistema independiente. Un único servidor Node.js atiende la API (`/api/...`) y entrega los archivos del frontend (`/`).

### 2.2 Usuarios
| Rol | Descripción |
|---|---|
| Visitante | No autenticado. Solo puede registrarse o iniciar sesión |
| Usuario registrado | Gestiona únicamente sus propias tareas |

### 2.3 Entorno de operación
- Servidor: Node.js 24.x, Express 5.x.
- Base de datos: MySQL 8 / MariaDB 10+.
- Cliente: navegadores modernos (Chrome, Edge, Firefox), escritorio y móvil. HTML + CSS + Alpine.js 3.x.
- Desarrollo: Windows + Git Bash. Producción: Hostinger (Web App Node.js).

## 3. Requisitos funcionales

Prioridad: Alta / Media / Baja. Los códigos HTTP están detallados en `api.md`.

### 3.1 Autenticación (módulo AUTH)

| ID | Requisito | Rol | Prioridad | Criterio de aceptación |
|---|---|---|---|---|
| RF-01 | El sistema debe permitir registrarse con nombre, correo y contraseña | Visitante | Alta | Dado un visitante, cuando envía nombre, correo y contraseña válidos, entonces recibe 201 con `{id, nombre, correo}` y la respuesta **no** incluye la contraseña ni su hash |
| RF-02 | El correo debe ser único; si ya existe se responde con error 409 | Visitante | Alta | Dado un correo ya registrado, cuando alguien intenta registrarse con él, entonces recibe 409 y no se crea una segunda cuenta |
| RF-03 | La contraseña debe tener mínimo 8 caracteres | Visitante | Alta | Dada una contraseña de 7 caracteres, cuando se envía el registro, entonces recibe 400 con error en el campo `password` |
| RF-04 | El sistema debe permitir iniciar sesión con correo y contraseña | Visitante | Alta | Dado un usuario registrado, cuando envía su correo y contraseña correctos, entonces recibe 200 y queda con sesión iniciada |
| RF-05 | Si las credenciales son incorrectas se responde 401 con un mensaje genérico (sin revelar cuál dato falló) | Visitante | Alta | Dado un correo inexistente **o** una contraseña errónea, cuando se intenta iniciar sesión, entonces en ambos casos recibe 401 con **el mismo** mensaje |
| RF-06 | Al iniciar sesión se crea una sesión mediante JWT en cookie httpOnly | Visitante | Alta | Dado un inicio de sesión correcto, entonces la respuesta trae la cabecera `Set-Cookie: token=…; HttpOnly` y el JWT no aparece en el cuerpo |
| RF-07 | El sistema debe permitir cerrar sesión eliminando la cookie | Usuario registrado | Alta | Dado un usuario con sesión, cuando cierra sesión, entonces recibe 204, la cookie queda borrada y la siguiente petición protegida responde 401 |
| RF-08 | El sistema debe permitir consultar el usuario autenticado actual | Usuario registrado | Media | Dado un usuario con sesión, cuando consulta `GET /api/auth/me`, entonces recibe 200 con sus datos; sin sesión recibe 401 |

### 3.2 Gestión de tareas (módulo TAREAS)

| ID | Requisito | Rol | Prioridad | Criterio de aceptación |
|---|---|---|---|---|
| RF-10 | El usuario autenticado puede crear una tarea con título (obligatorio), descripción, prioridad y fecha límite (opcionales) | Usuario registrado | Alta | Dado un usuario con sesión, cuando crea una tarea enviando solo el título, entonces recibe 201 con la tarea creada, prioridad `media` y estado pendiente |
| RF-11 | El usuario puede listar sus tareas | Usuario registrado | Alta | Dados dos usuarios con tareas, cuando uno lista sus tareas, entonces recibe 200 con **solo** las suyas |
| RF-12 | El usuario puede filtrar sus tareas por estado (pendiente / completada) | Usuario registrado | Media | Dado un usuario con tareas en ambos estados, cuando lista con `?estado=completada`, entonces recibe solo las completadas; con un valor no válido (`?estado=x`) recibe 400 |
| RF-13 | El usuario puede ver el detalle de una tarea suya | Usuario registrado | Alta | Dada una tarea del usuario, cuando consulta su id, entonces recibe 200 con todos sus campos |
| RF-14 | El usuario puede editar título, descripción, prioridad y fecha límite de una tarea suya | Usuario registrado | Alta | Dada una tarea del usuario, cuando la edita con datos válidos, entonces recibe 200 con la tarea actualizada y los cambios persisten |
| RF-15 | El usuario puede marcar una tarea como completada o pendiente | Usuario registrado | Alta | Dada una tarea pendiente, cuando envía `{completada: true}`, entonces recibe 200 con la tarea completada; con `false` vuelve a pendiente |
| RF-16 | El usuario puede eliminar una tarea suya | Usuario registrado | Alta | Dada una tarea del usuario, cuando la elimina, entonces recibe 204 y una consulta posterior a esa tarea responde 404 (ver RN-04 y PA-01) |
| RF-17 | Si la tarea no existe o pertenece a otro usuario se responde 404 | Usuario registrado | Alta | Dada una tarea de otro usuario (o un id inexistente), cuando se intenta ver, editar, completar o eliminar, entonces se recibe 404 y la tarea no cambia |
| RF-18 | Las tareas se listan ordenadas: pendientes primero, luego por fecha límite | Usuario registrado | Baja | Dada una lista con tareas pendientes y completadas, cuando se lista, entonces las pendientes aparecen primero y, dentro de cada grupo, por fecha límite ascendente (falta definir dónde van las tareas sin fecha: PA-11) |

### 3.3 Validaciones (módulo VAL)

| ID | Requisito | Rol | Prioridad | Criterio de aceptación |
|---|---|---|---|---|
| RF-20 | El título es obligatorio, de 1 a 150 caracteres | Usuario registrado | Alta | Dado un título vacío o de 151 caracteres, cuando se crea o edita la tarea, entonces se recibe 400 con error en `titulo` |
| RF-21 | La descripción admite máximo 1000 caracteres | Usuario registrado | Media | Dada una descripción de 1001 caracteres, cuando se guarda, entonces se recibe 400 con error en `descripcion` |
| RF-22 | La prioridad solo admite: `baja`, `media`, `alta` (por defecto `media`) | Usuario registrado | Alta | Dada la prioridad `urgente`, cuando se guarda, entonces se recibe 400; si no se envía prioridad, la tarea queda en `media` |
| RF-23 | La fecha límite, si se envía, debe tener formato `AAAA-MM-DD` | Usuario registrado | Media | Dada la fecha `05/12/2026` (o una fecha inexistente como `2026-02-30`), cuando se guarda, entonces se recibe 400 con error en `fecha_limite` |
| RF-24 | Ante datos inválidos se responde 400 indicando los campos con error | Usuario registrado / Visitante | Alta | Dado un envío con dos campos inválidos, entonces la respuesta 400 detalla **ambos** campos con un mensaje que explica cómo corregirlos |

### 3.4 Interfaz web (módulo UI)

| ID | Requisito | Rol | Prioridad | Criterio de aceptación |
|---|---|---|---|---|
| RF-30 | Pantallas de registro e inicio de sesión | Visitante | Alta | Dado un visitante, cuando abre las pantallas de registro e inicio de sesión, entonces puede crear su cuenta y entrar sin usar herramientas externas |
| RF-31 | Pantalla principal con la lista de tareas y un formulario para crear | Usuario registrado | Alta | Dado un usuario con sesión, cuando abre `/`, entonces ve su lista de tareas y puede crear una nueva desde ahí |
| RF-32 | Acciones visibles por tarea: editar, completar/reabrir, eliminar (con confirmación) | Usuario registrado | Alta | Dada una tarea en la lista, entonces tiene acceso a editar, completar/reabrir y eliminar; al elegir eliminar aparece una confirmación con el nombre de la tarea y nada se borra si se cancela |
| RF-33 | Filtro visible por estado | Usuario registrado | Media | Dada la lista, cuando se elige "Completadas", entonces solo se ven las completadas y el filtro activo se distingue por algo más que el color |
| RF-34 | Mensajes claros de éxito y de error | Usuario registrado / Visitante | Alta | Dada una acción que termina bien, entonces se muestra un mensaje de éxito; si falla, un mensaje comprensible sin códigos ni datos técnicos |
| RF-35 | Un visitante no autenticado que entra a la pantalla principal es redirigido al inicio de sesión | Visitante | Alta | Dado un visitante sin sesión (o con la sesión vencida), cuando abre `/`, entonces termina en la pantalla de inicio de sesión |

## 4. Reglas del negocio

| ID | Regla |
|---|---|
| RN-01 | Cada tarea pertenece a un solo usuario, y solo ese usuario puede verla o modificarla. Para cualquier otro, la tarea "no existe" (RF-17) |
| RN-02 | Un correo solo puede tener una cuenta (RF-02). El formulario de registro avisa en tiempo real si el formato es inválido; la unicidad se confirma al enviarlo |
| RN-03 | Toda tarea nueva se crea **pendiente** y, si no se indica prioridad, con prioridad **media** (RF-10, RF-22) |
| RN-04 | Eliminación de tareas: hoy se define como **eliminación física** (RF-16). El estándar de base de datos de Shonna Tech pide eliminación lógica (estado activo/inactivo) e indicar quién puede restaurar. **Pendiente de decisión: PA-01** |
| RN-05 | Una tarea es **vencida** si está pendiente y su fecha límite es anterior a la fecha de hoy. Una tarea sin fecha límite nunca vence (por confirmar en PA-11) |

## 5. Requisitos no funcionales

| ID | Categoría | Requisito | Cómo se verifica |
|---|---|---|---|
| RNF-01 | Seguridad | Las contraseñas se almacenan con hash `bcrypt` (nunca en texto plano) | En la BD, `password_hash` empieza por `$2b$12$`; una prueba automática verifica que la respuesta de registro no incluye la contraseña |
| RNF-02 | Seguridad | Todas las consultas a la BD usan sentencias preparadas (prevención de inyección SQL) | Revisión de código: solo `pool.execute(sql, [params])`. Prueba: un título `' OR 1=1 --` se guarda como texto literal |
| RNF-03 | Seguridad | Credenciales y secretos solo en variables de entorno; `.env` nunca se sube a GitHub | `git ls-files` no lista `.env`; `.gitignore` lo excluye |
| RNF-04 | Seguridad | Cookie de sesión con `httpOnly`, `sameSite` y `secure` en producción | En producción, la cabecera `Set-Cookie` contiene `HttpOnly; SameSite=Strict; Secure` |
| RNF-05 | Seguridad | En producción se usa HTTPS | `http://` redirige a `https://` y el certificado es válido |
| RNF-06 | Seguridad | Límite de intentos en login para reducir ataques de fuerza bruta | Al superar el número de intentos configurado (`03-sdd.md` §6) se recibe 429 |
| RNF-07 | Seguridad | Los errores internos no exponen detalles técnicos (stack trace) al cliente en producción | Con `NODE_ENV=production`, un error forzado responde 500 sin stack ni rutas de archivos |
| RNF-08 | Rendimiento | Las operaciones CRUD responden en menos de 500 ms en condiciones normales | Tiempos medidos con Thunder Client o en las pruebas automáticas |
| RNF-09 | Usabilidad | La interfaz funciona en pantallas desde 360 px de ancho | Vista responsive de DevTools a 360 px: todo usable y sin scroll horizontal |
| RNF-10 | Accesibilidad | Los estados y mensajes no se comunican solo con color: llevan texto o icono | Revisión con el punto 2 del checklist de `04-guia-diseno.md` §8 |
| RNF-11 | Mantenibilidad | Código organizado en MVC, con nombres descriptivos y en español coherente | Estructura igual a `03-sdd.md` §3; sin SQL fuera de `models/` |
| RNF-12 | Portabilidad | La app se configura solo con variables de entorno (puerto, BD, secreto) y corre igual en local y producción | El mismo commit corre en local y en Hostinger cambiando solo las variables de entorno |
| RNF-13 | Calidad | Pruebas automáticas que cubren los endpoints principales (`npm test`) | `npm test` en verde y con al menos una prueba por endpoint |
| RNF-14 | Versionado | Repositorio público en GitHub con commits por etapa y README de instalación | Historial de GitHub y README revisados al cerrar cada etapa |
| RNF-15 | Diseño | La interfaz sigue `04-guia-diseno.md` y usa sus design tokens; no se escriben colores ni medidas sueltas en el CSS | En `estilos.css` no hay colores hex ni medidas fuera de `var(--…)` |
| RNF-16 | Accesibilidad | La interfaz cumple el checklist WCAG 2.2 AA de la guía de diseño (contraste, teclado, foco visible, etiquetas) | Checklist de `04-guia-diseno.md` §8 completo y Lighthouse de accesibilidad ≥ 90 |
| RNF-17 | Seguridad | La política de seguridad de contenido (CSP) de `helmet` se mantiene activa y es compatible con Alpine.js | La respuesta trae la cabecera `Content-Security-Policy` y la consola del navegador no muestra errores de CSP |
| RNF-18 | Señal débil / disponibilidad | Cero CDN: librerías, fuentes e iconos se sirven desde el propio servidor | La pestaña Red de DevTools no muestra peticiones a otros dominios; en local la app funciona sin internet |

Faltan dos categorías mínimas del estándar, que quedan como preguntas: **disponibilidad** con una meta medible (PA-08) y **auditoría y registro de accesos** (PA-04).

## 6. Matriz de roles y permisos

| Acción | Visitante | Usuario registrado |
|---|---|---|
| Registrarse | Sí | No (ya tiene cuenta) |
| Iniciar sesión | Sí | — |
| Cerrar sesión / consultar su usuario | No | Sí |
| Crear tarea | No | Sí |
| Listar, filtrar y ver **sus** tareas | No | Sí |
| Editar, completar y eliminar **sus** tareas | No | Sí |
| Ver o modificar tareas **de otro** usuario | No | No (responde 404) |
| Consultar `/api/salud` | Sí | Sí |

## 7. Interfaces externas

### 7.1 API REST (resumen)
| Método | Ruta | Descripción | Auth | RF |
|---|---|---|---|---|
| POST | `/api/auth/registro` | Registrar usuario | No | RF-01 a RF-03 |
| POST | `/api/auth/login` | Iniciar sesión | No | RF-04 a RF-06 |
| POST | `/api/auth/logout` | Cerrar sesión | Sí | RF-07 |
| GET | `/api/auth/me` | Usuario actual | Sí | RF-08 |
| GET | `/api/tareas?estado=` | Listar tareas | Sí | RF-11, RF-12, RF-18 |
| GET | `/api/tareas/:id` | Detalle | Sí | RF-13, RF-17 |
| POST | `/api/tareas` | Crear | Sí | RF-10, RF-20 a RF-24 |
| PUT | `/api/tareas/:id` | Editar | Sí | RF-14, RF-17, RF-20 a RF-24 |
| PATCH | `/api/tareas/:id/estado` | Completar / reabrir | Sí | RF-15, RF-17 |
| DELETE | `/api/tareas/:id` | Eliminar | Sí | RF-16, RF-17 |
| GET | `/api/salud` | Verificar que el servidor y la BD responden | No | — (operación) |

El detalle de cada endpoint está en `api.md`, y el diseño, en `03-sdd.md` §5. El prefijo de versión (`/api/v1`) y el formato de respuesta están pendientes de PA-02.

### 7.2 Interfaz de usuario
Las pantallas, colores, tipografía y componentes están definidos en `04-guia-diseno.md` (pantallas P-01 a P-08).

## 8. Matriz de trazabilidad (requisito → etapa del plan)

| Requisitos | Etapa |
|---|---|
| RF-10 a RF-18 (en memoria) | 2 |
| RF-20 a RF-24, RNF-07 | 3 |
| RNF-11 | 4 |
| RNF-15, RNF-16 (diseño y mockups) | 5A |
| RF-30 a RF-34, RNF-09, RNF-10, RNF-15 a RNF-18 (construcción) | 5B |
| RNF-02, RNF-03, RNF-12 (persistencia) | 6 |
| RF-01 a RF-08, RF-35, RNF-01, RNF-04, RNF-06 | 7 |
| RNF-13 | 8 |
| RNF-05, despliegue | 9 |
| RNF-14 | 1 y 10 |

La trazabilidad hacia tablas y rutas está en `03-sdd.md` §14.

## 9. Preguntas abiertas

| ID | Pregunta | Opciones | Afecta |
|---|---|---|---|
| PA-01 | **Eliminación de tareas.** El SRS define borrado físico (RF-16) y el estándar de base de datos de Shonna Tech exige eliminación lógica (campo de estado activo/inactivo) e indicar quién restaura. ¿Cuál se aplica? | **A.** Adoptar la eliminación lógica: columna `estado`; "Eliminar" pasa a inactivar; definir si el usuario puede restaurar (cambia RF-16, la tabla `tareas` y `api.md`). **B.** Mantener el borrado físico y registrar la excepción como ADR, con el motivo (proyecto personal de aprendizaje, sin datos de clientes) | RF-16, RN-04, `03-sdd.md` §4 |
| PA-04 | **Auditoría y registro de accesos.** El estándar pide las tablas `auditoria` y `log_accesos`. ¿Se incluyen en esta versión? | **A.** Incluir `log_accesos` (inicios de sesión) en la etapa 7 y `auditoria` de tareas. **B.** Solo `log_accesos`. **C.** Ninguna, registrada como excepción (ADR) | Nuevos RNF; `03-sdd.md` §4 |
| PA-08 | **Disponibilidad.** ¿Hay una meta (p. ej. "la app responde el 99 % del mes") o basta con lo que dé el plan de Hostinger? | Meta medible o "sin compromiso, proyecto de portafolio" | Nuevo RNF |
| PA-11 | **Orden y vencimiento.** En RF-18, ¿las tareas sin fecha límite van al final de su grupo? ¿Una tarea con fecha límite **hoy** ya está vencida, o vence al terminar el día? | Propuesta: sin fecha al final; vence al día siguiente de la fecha límite | RF-18, RN-05 |

PA-02 (formato de la API) está en `03-sdd.md`.
