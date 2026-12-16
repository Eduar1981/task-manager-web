# SRS — Especificación de Requisitos de Software — task-manager-web

| Versión | Fecha | Estado | Autor |
|---|---|---|---|
| 1.5 | 2026-12-15 | En revisión | Eduar Corrales — Shonna Tech |

**Referencia:** estructura basada en IEEE 830 / ISO/IEC/IEEE 29148, simplificada, y en el estándar de documentación de Shonna Tech.

## Control de versiones

| Versión | Fecha | Cambios | Requisitos afectados |
|---|---|---|---|
| 1.0 | 2026-12-05 | Versión inicial | — |
| 1.1 | 2026-12-05 | Frontend con Alpine.js + Fetch; requisitos de diseño, accesibilidad y CSP | RNF-15, RNF-16, RNF-17 |
| 1.2 | 2026-12-09 | Formato del estándar: columnas Rol y Criterios de aceptación en los RF, columna "Cómo se verifica" en los RNF, reglas del negocio (RN), matriz de roles y permisos, preguntas abiertas. Nuevo RNF-18 (cero CDN), que ya estaba decidido en el SDD (ADR-008) y la guía de diseño. Sin cambios en el texto de los requisitos existentes | RNF-18 (nuevo); RF-01 a RF-35 y RNF-01 a RNF-17 (solo formato) |
| 1.3 | 2026-12-09 | Decisiones de Eduar: **eliminación lógica** sin restaurar en la v1 (PA-01, ADR-010); **API según el estándar** Shonna (PA-02, ADR-011); **solo registro de accesos** (PA-04, ADR-012). Se modifican RF-16 (texto y criterio), RF-12 y RF-15 (criterios con las rutas nuevas), RN-02 (correo en minúsculas) y RN-04 (decidida). Nuevos RF-19 (paginación) y RNF-19 (registro de accesos). Nueva PA-13 (token CSRF) | RF-12, RF-15, RF-16, RF-19, RN-02, RN-04, RNF-19 |
| 1.4 | 2026-12-09 | Decisiones de Eduar: **fechas de la tarea** (PA-11, ADR-013): fecha de inicio obligatoria, fecha fin estimada opcional (reemplaza a la fecha límite) y fecha real de cierre al completar; **token CSRF** (PA-13, ADR-014). PA-12 resuelta por el estándar de backend §4 (contraseña de 8 a 72 caracteres). Se modifican RF-03, RF-10, RF-14, RF-15, RF-18, RF-23 y RN-05; nuevos RN-06 y RNF-20 | RF-03, RF-10, RF-14, RF-15, RF-18, RF-23, RN-05, RN-06, RNF-20 |
| 1.5 | 2026-12-15 | Decisión de Eduar (PA-14 de la guía de diseño): la lista se ajusta al estándar UI/UX §2.1 con **buscador** y **orden por columna**. Nuevos RF-25 (buscar), RF-26 (ordenar) y RF-36 (buscador y orden en la interfaz, con el estado en la URL). Sin `orden`, el orden sigue siendo el de RF-18 | RF-25, RF-26, RF-36 (nuevos); RF-11, RF-18 |

---

## 1. Introducción

### 1.1 Propósito
Este documento define qué debe hacer `task-manager-web`. Sirve como guía para el desarrollo y como criterio para verificar que el sistema está completo.

### 1.2 Alcance
Aplicación web de gestión de tareas personales con autenticación de usuarios, API REST JSON en Node.js/Express, base de datos MySQL y frontend en HTML + CSS + Alpine.js que consume la API con Fetch (sin frameworks que requieran compilación). El detalle está en `01-ambito.md`.

### 1.3 Definiciones
| Término | Significado |
|---|---|
| Tarea | Actividad registrada por un usuario, con título, descripción, prioridad, fecha de inicio, fecha fin estimada y estado (pendiente/completada) |
| API REST | Interfaz HTTP que intercambia datos en JSON |
| CRUD | Crear, Leer, Actualizar, Eliminar |
| JWT | JSON Web Token, credencial firmada que identifica la sesión |
| Middleware | Función de Express que se ejecuta entre la petición y la respuesta |
| Alpine.js | Librería ligera de JavaScript que da interactividad al HTML mediante atributos (`x-data`, `x-for`, `x-model`) |
| Design tokens | Valores de diseño (colores, tamaños, espacios) definidos como variables CSS |
| Fecha fin estimada | Fecha aproximada en que se espera terminar la tarea (opcional). El fin **real** es cuando se marca como completada (ADR-013) |
| Tarea vencida | Tarea pendiente cuya fecha fin estimada ya pasó (ver RN-05) |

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
| RF-03 | La contraseña debe tener entre 8 y 72 caracteres *(máximo agregado en v1.4: bcrypt solo usa los primeros 72 bytes, estándar de backend §4)* | Visitante | Alta | Dada una contraseña de 7 o de 73 caracteres, cuando se envía el registro, entonces recibe 400 con error en el campo `password` |
| RF-04 | El sistema debe permitir iniciar sesión con correo y contraseña | Visitante | Alta | Dado un usuario registrado, cuando envía su correo y contraseña correctos, entonces recibe 200 y queda con sesión iniciada |
| RF-05 | Si las credenciales son incorrectas se responde 401 con un mensaje genérico (sin revelar cuál dato falló) | Visitante | Alta | Dado un correo inexistente **o** una contraseña errónea, cuando se intenta iniciar sesión, entonces en ambos casos recibe 401 con **el mismo** mensaje |
| RF-06 | Al iniciar sesión se crea una sesión mediante JWT en cookie httpOnly | Visitante | Alta | Dado un inicio de sesión correcto, entonces la respuesta trae la cabecera `Set-Cookie: token=…; HttpOnly` y el JWT no aparece en el cuerpo |
| RF-07 | El sistema debe permitir cerrar sesión eliminando la cookie | Usuario registrado | Alta | Dado un usuario con sesión, cuando cierra sesión, entonces recibe 200, la cookie queda borrada y la siguiente petición protegida responde 401 |
| RF-08 | El sistema debe permitir consultar el usuario autenticado actual | Usuario registrado | Media | Dado un usuario con sesión, cuando consulta `GET /api/v1/auth/me`, entonces recibe 200 con sus datos; sin sesión recibe 401 |

### 3.2 Gestión de tareas (módulo TAREAS)

| ID | Requisito | Rol | Prioridad | Criterio de aceptación |
|---|---|---|---|---|
| RF-10 | El usuario autenticado puede crear una tarea con título y fecha de inicio (obligatorios; si no envía la fecha de inicio se usa la de hoy), y descripción, prioridad y fecha fin estimada (opcionales) *(modificado en v1.4)* | Usuario registrado | Alta | Dado un usuario con sesión, cuando crea una tarea enviando solo el título, entonces recibe 201 con la tarea creada, prioridad `media`, estado pendiente y `fecha_inicio` igual a la fecha de hoy en Colombia |
| RF-11 | El usuario puede listar sus tareas | Usuario registrado | Alta | Dados dos usuarios con tareas, cuando uno lista sus tareas, entonces recibe 200 con **solo** las suyas |
| RF-12 | El usuario puede filtrar sus tareas por estado (pendiente / completada) | Usuario registrado | Media | Dado un usuario con tareas en ambos estados, cuando lista con `?completada=true`, entonces recibe solo las completadas (con `false`, solo las pendientes); con un valor no válido (`?completada=x`) o un filtro que no existe recibe 400 |
| RF-13 | El usuario puede ver el detalle de una tarea suya | Usuario registrado | Alta | Dada una tarea del usuario, cuando consulta su id, entonces recibe 200 con todos sus campos |
| RF-14 | El usuario puede editar título, descripción, prioridad, fecha de inicio y fecha fin estimada de una tarea suya *(modificado en v1.4)* | Usuario registrado | Alta | Dada una tarea del usuario, cuando la edita con datos válidos, entonces recibe 200 con la tarea actualizada y los cambios persisten; los campos que no envía no cambian |
| RF-15 | El usuario puede marcar una tarea como completada o pendiente. Al completarla se registra automáticamente la fecha y hora real de cierre; al reabrirla se borra *(modificado en v1.4)* | Usuario registrado | Alta | Dada una tarea pendiente, cuando envía `PATCH` con `{"completada": true}`, entonces recibe 200 con `completada: true` y `completada_en` con la fecha y hora actual; con `false` vuelve a pendiente y `completada_en` queda en `null` |
| RF-16 | El usuario puede eliminar una tarea suya. La eliminación es **lógica**: la tarea pasa a estado inactivo, deja de mostrarse y no se puede restaurar desde la aplicación en la versión 1 *(modificado en v1.3)* | Usuario registrado | Alta | Dada una tarea del usuario, cuando la elimina, entonces recibe 200, la tarea deja de aparecer en la lista y en los conteos, y verla, editarla o eliminarla de nuevo responde 404. En la base de datos el registro sigue existiendo con `estado = 'inactivo'` (RN-04) |
| RF-17 | Si la tarea no existe o pertenece a otro usuario se responde 404 | Usuario registrado | Alta | Dada una tarea de otro usuario (o un id inexistente), cuando se intenta ver, editar, completar o eliminar, entonces se recibe 404 y la tarea no cambia |
| RF-18 | Las tareas se listan ordenadas: pendientes primero, luego por fecha fin estimada (las que no tienen van al final de su grupo), luego por fecha de inicio *(modificado en v1.4)* | Usuario registrado | Baja | Dada una lista con tareas pendientes y completadas, con y sin fecha fin estimada, cuando se lista, entonces las pendientes aparecen primero; dentro de cada grupo, por fecha fin estimada ascendente, y las que no tienen fecha fin, al final ordenadas por fecha de inicio |
| RF-19 | La lista de tareas se entrega paginada: 20 por página por defecto y máximo 100 *(nuevo en v1.3, estándar de APIs §5)* | Usuario registrado | Media | Dadas 25 tareas, cuando se lista sin parámetros, entonces se reciben 20 y `meta` indica `total: 25` y `total_paginas: 2`; con `?pagina=2` se reciben las 5 restantes; con `?por_pagina=500` se usan 100 |
| RF-25 | El usuario puede buscar sus tareas por un texto que aparezca en el título o en la descripción, sin distinguir mayúsculas ni tildes *(nuevo en v1.5, estándar UI/UX §2.1)* | Usuario registrado | Media | Dadas «Pagar arriendo» y «Comprar tóner», cuando lista con `?buscar=ARRI`, entonces recibe solo «Pagar arriendo», y con `?buscar=toner` recibe «Comprar tóner». La búsqueda se combina con el filtro de estado y la paginación (`meta.total` cuenta solo los resultados). `?buscar=` vacío equivale a no buscar; más de 100 caracteres recibe 400 |
| RF-26 | El usuario puede ordenar la lista por título, prioridad o fecha fin estimada, de forma ascendente o descendente. Sin `orden` se usa el orden de RF-18 *(nuevo en v1.5, estándar UI/UX §2.1)* | Usuario registrado | Media | Dadas tareas de las tres prioridades, cuando lista con `?orden=prioridad&dir=desc`, entonces recibe primero las altas, luego las medias y luego las bajas (por importancia, no alfabético). Con `orden=fecha_fin_estimada`, las tareas sin fecha fin van al final en las dos direcciones. Los empates se resuelven con el orden de RF-18. Un `orden` o un `dir` no válido, o `dir` sin `orden`, recibe 400 |

### 3.3 Validaciones (módulo VAL)

| ID | Requisito | Rol | Prioridad | Criterio de aceptación |
|---|---|---|---|---|
| RF-20 | El título es obligatorio, de 1 a 150 caracteres | Usuario registrado | Alta | Dado un título vacío o de 151 caracteres, cuando se crea o edita la tarea, entonces se recibe 400 con error en `titulo` |
| RF-21 | La descripción admite máximo 1000 caracteres | Usuario registrado | Media | Dada una descripción de 1001 caracteres, cuando se guarda, entonces se recibe 400 con error en `descripcion` |
| RF-22 | La prioridad solo admite: `baja`, `media`, `alta` (por defecto `media`) | Usuario registrado | Alta | Dada la prioridad `urgente`, cuando se guarda, entonces se recibe 400; si no se envía prioridad, la tarea queda en `media` |
| RF-23 | La fecha de inicio (obligatoria) y la fecha fin estimada (opcional) deben tener formato `AAAA-MM-DD` y ser fechas reales; la fecha fin estimada no puede ser anterior a la de inicio *(modificado en v1.4)* | Usuario registrado | Media | Dada la fecha `05/12/2026`, una fecha inexistente como `2026-02-30`, una fecha de inicio vacía (`null`) o una fecha fin anterior a la de inicio, cuando se guarda, entonces se recibe 400 con el error en el campo correspondiente |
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
| RF-36 | Buscador y orden visibles en la lista; la búsqueda, el filtro, el orden y la página quedan en la URL *(nuevo en v1.5)* | Usuario registrado | Media | Dada la lista, cuando el usuario escribe en el buscador, entonces la lista se actualiza sola unos 300 ms después de dejar de escribir y vuelve a la página 1, y el botón ✕ limpia la búsqueda. En escritorio, el clic en el encabezado Tarea, Prioridad o Fechas ordena por esa columna y muestra una flecha con la dirección (no solo color, con `aria-sort`); en móvil se ordena con el selector «Ordenar por». Si no hay resultados se ve «No hay resultados para «texto»» con el botón «Limpiar búsqueda». Al recargar la página, la búsqueda, el filtro, el orden y la página siguen iguales |

## 4. Reglas del negocio

| ID | Regla |
|---|---|
| RN-01 | Cada tarea pertenece a un solo usuario, y solo ese usuario puede verla o modificarla. Para cualquier otro, la tarea "no existe" (RF-17) |
| RN-02 | Un correo solo puede tener una cuenta (RF-02). El correo se guarda **en minúsculas y sin espacios**, para que `Ana@Correo.com` y `ana@correo.com` se detecten como el mismo (estándar de BD §1.1). El formulario de registro avisa en tiempo real si el formato es inválido; la unicidad se confirma al enviarlo |
| RN-03 | Toda tarea nueva se crea **pendiente** y, si no se indica prioridad, con prioridad **media** (RF-10, RF-22) |
| RN-04 | Eliminación **lógica** de tareas (RF-16, ADR-010): "eliminar" cambia `estado` a `inactivo`. Las tareas inactivas no aparecen en ninguna consulta del usuario y responden 404. **Nadie puede restaurarlas** desde la aplicación en la versión 1 |
| RN-05 | Una tarea es **vencida** si está pendiente y su fecha fin estimada es anterior a la fecha de hoy en Colombia. Una tarea sin fecha fin estimada nunca vence. Una tarea con fecha fin **hoy** todavía no está vencida. La API lo calcula y lo entrega en el campo `vencida` *(modificada en v1.4, ADR-013)* |
| RN-06 | El **cierre real** de una tarea es el momento en que se marca como completada: el servidor guarda esa fecha y hora en `completada_en` (el cliente no puede enviarla). Si la tarea se reabre, el cierre se borra *(nueva en v1.4, ADR-013)* |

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
| RNF-19 | Auditoría y registro de accesos | Se registran en `log_accesos` los inicios de sesión exitosos y fallidos, los cierres de sesión, las sesiones expiradas y los bloqueos por exceso de intentos, con IP, navegador y fecha. Nunca se guarda la contraseña escrita. Se conservan 12 meses. No se audita cada cambio de las tareas (excepción ADR-012) *(nuevo en v1.3)* | Tras un login fallido, `log_accesos` tiene una fila `login_fallido` con el correo intentado y sin contraseña |
| RNF-20 | Seguridad | Las peticiones que modifican datos (`POST`, `PATCH`, `DELETE`) llevan un token CSRF en la cabecera `X-CSRF-Token`, además de la cookie `SameSite=Strict` (ADR-014) *(nuevo en v1.4)* | Un `PATCH` sin la cabecera o con un token alterado responde 403 y se registra `acceso_denegado` en `log_accesos` |

Falta una categoría mínima del estándar, que queda como pregunta: **disponibilidad** con una meta medible (PA-08).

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
| Consultar `/api/v1/salud` | Sí | Sí |

## 7. Interfaces externas

### 7.1 API REST (resumen)
Rutas según el estándar de APIs (ADR-011): prefijo `/api/v1` y tareas identificadas por `uuid`.

| Método | Ruta | Descripción | Auth | RF |
|---|---|---|---|---|
| POST | `/api/v1/auth/registro` | Registrar usuario | No | RF-01 a RF-03 |
| POST | `/api/v1/auth/login` | Iniciar sesión | No | RF-04 a RF-06 |
| POST | `/api/v1/auth/logout` | Cerrar sesión | Sí | RF-07 |
| GET | `/api/v1/auth/me` | Usuario actual | Sí | RF-08 |
| GET | `/api/v1/tareas?completada=&buscar=&orden=&dir=&pagina=&por_pagina=` | Listar, buscar y ordenar tareas | Sí | RF-11, RF-12, RF-18, RF-19, RF-25, RF-26 |
| GET | `/api/v1/tareas/{uuid}` | Detalle | Sí | RF-13, RF-17 |
| POST | `/api/v1/tareas` | Crear | Sí | RF-10, RF-20 a RF-24 |
| PATCH | `/api/v1/tareas/{uuid}` | Editar y completar / reabrir | Sí | RF-14, RF-15, RF-17, RF-20 a RF-24 |
| DELETE | `/api/v1/tareas/{uuid}` | Eliminar (lógico) | Sí | RF-16, RF-17 |
| GET | `/api/v1/salud` | Verificar que el servicio está en línea | No | — (operación) |

El detalle de cada endpoint está en `api.md`, y el diseño, en `03-sdd.md` §5.

### 7.2 Interfaz de usuario
Las pantallas, colores, tipografía y componentes están definidos en `04-guia-diseno.md` (pantallas P-01 a P-08).

## 8. Matriz de trazabilidad (requisito → etapa del plan)

| Requisitos | Etapa |
|---|---|
| RF-10 a RF-19 (en memoria) | 2 |
| RF-20 a RF-24, RNF-07 (y fechas de ADR-013) | 3 |
| RNF-11 | 4 |
| RNF-15, RNF-16 (diseño y mockups) | 5A |
| RF-25, RF-26 (en la API en memoria), RF-30 a RF-34, RF-36, RNF-09, RNF-10, RNF-15 a RNF-18 (construcción) | 5B |
| RNF-02, RNF-03, RNF-12 (persistencia; RF-25 y RF-26 pasan a SQL) | 6 |
| RF-01 a RF-08, RF-35, RNF-01, RNF-04, RNF-06, RNF-19, RNF-20 | 7 |
| RNF-13 | 8 |
| RNF-05, despliegue | 9 |
| RNF-14 | 1 y 10 |

La trazabilidad hacia tablas y rutas está en `03-sdd.md` §14.

## 9. Preguntas abiertas

| ID | Pregunta | Opciones | Afecta |
|---|---|---|---|
| ~~PA-01~~ | ~~Eliminación de tareas~~ | **Resuelta (2026-12-09):** eliminación lógica, sin restaurar en la v1 → ADR-010 | RF-16, RN-04 |
| ~~PA-04~~ | ~~Auditoría y registro de accesos~~ | **Resuelta (2026-12-09):** solo `log_accesos`; `auditoria` como excepción → ADR-012 | RNF-19 |
| PA-08 | **Disponibilidad.** ¿Hay una meta (p. ej. "la app responde el 99 % del mes") o basta con lo que dé el plan de Hostinger? | Meta medible o "sin compromiso, proyecto de portafolio" | Nuevo RNF |
| ~~PA-11~~ | ~~Orden y vencimiento~~ | **Resuelta (2026-12-09):** fecha de inicio obligatoria, fecha fin estimada opcional y cierre real al completar → ADR-013 | RF-18, RN-05, RN-06 |
| ~~PA-14~~ | ~~Buscador y orden por columna~~ (de `04-guia-diseno.md`) | **Resuelta (2026-12-15, Eduar):** se ajusta al estándar; nuevos RF-25, RF-26 y RF-36 | RF-11, RF-18 |

PA-02 (resuelta → ADR-011) y PA-13 (resuelta → ADR-014) están en `03-sdd.md` §15. PA-12 (longitud máxima de la contraseña) se resolvió con el estándar de backend §4: RF-03.
