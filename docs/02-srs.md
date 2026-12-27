# SRS — Especificación de Requisitos de Software — task-manager-web

| Versión | Fecha | Estado | Autor |
|---|---|---|---|
| 1.10 | 2026-12-26 | En revisión | Eduar Corrales — Shonna Tech |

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
| 1.6 | 2026-12-21 | Decisiones de Eduar: **pomodoro por tarea** (iteración 11, módulo POMO). El inicio y la duración los guarda y calcula el servidor; el temporizador se recupera al recargar o al volver a iniciar sesión; un solo pomodoro activo por usuario; sin pausa (se termina como «interrumpido»); aviso dentro de la página siempre; tiempo invertido en el detalle; exportación a CSV (UTF-8 con BOM, protegido contra fórmulas) y JSON. Eliminar o completar una tarea conserva sus tiempos y avisa los minutos guardados. Ciclo de 4 para el descanso largo, que se reinicia después del 4.º y al cambiar el día. Fechas y rangos en hora de Colombia aunque la base esté en UTC. La barra no tapa la última tarea (360 × 640). Se modifican RF-13 y RF-16; nuevos RF-40 a RF-49, RN-07 a RN-12, RNF-21 a RNF-23 | RF-13, RF-16, RF-40 a RF-49, RN-07 a RN-12, RNF-21 a RNF-23 |
| 1.7 | 2026-12-24 | Pedido de Eduar para el paso 3 de la iteración 11: **botón «Iniciar» visible** en cada tarea pendiente de la lista (en escritorio, junto al ⋮ en la columna Opciones; en móvil, en la tarjeta; 44 px de alto), sin quitarlo del menú ⋮ ni de «Más detalles». En la tarea con el pomodoro en curso el botón se cambia por el tiempo restante, y en las demás queda deshabilitado con el motivo. Nuevo **RF-37**: botón para mostrar u ocultar la contraseña en el inicio de sesión y el registro. Se modifica RF-48 | RF-37 (nuevo); RF-48 |
| 1.8 | 2026-12-24 | Decisiones de Eduar antes de programar el paso 3: el botón pasa de «Iniciar» a **«Tomar tiempo»** (lista, menú ⋮ y detalle) y abre el modal **«Tomar tiempo»** con las duraciones **configurables**: trabajo 25 min (1 a 120), descanso 5 (1 a 60), descanso largo 15 (1 a 60) y descanso largo cada 4 pomodoros (2 a 10), con validación en tiempo real y en el servidor. El foco va a «Iniciar pomodoro» al abrir. Los cambios se guardan en «Solo esta tarea» (por defecto) o en «Todas mis tareas». «Restablecer valores» vuelve a los generales si la tarea tiene valores propios (y al iniciar los quita), o a los de fábrica si no tiene. En móvil, el contenido del modal se desplaza y los botones quedan siempre visibles, también a 360 × 640 y con el teclado abierto. Prioridad: tarea > general del usuario > fábrica. Los cambios no afectan el pomodoro en curso ni las sesiones guardadas: cada sesión guarda una copia (ADR-021). Sin inicio automático. RF-37 sin `aria-pressed`. Se modifican RF-37, RF-40, RF-43, RF-44, RF-48, RF-49, RN-07, RN-09 y RN-12; nuevos RF-50, RF-51 y RN-13; PA-15 (ciclo con tareas de ciclos distintos) abierta y resuelta el mismo día con la opción A | RF-37, RF-40, RF-43, RF-44, RF-48 a RF-51, RN-07, RN-09, RN-12, RN-13 |
| 1.9 | 2026-12-26 | Pedido de Eduar para la parte A de la interfaz del pomodoro: **cierre de modales con un clic por fuera**, igual para todos los modales. «Más detalles» y los avisos se cierran; en las confirmaciones equivale a «Cancelar» y nunca ejecuta la acción; un formulario sin cambios se cierra y uno con cambios no, para no perder lo escrito. El clic debe empezar y terminar fuera del modal (seleccionar texto adentro y soltar afuera no cierra) y el foco vuelve al botón que lo abrió. ✕ y Esc siguen igual. Nuevo RF-38 | RF-38 (nuevo) |
| 1.10 | 2026-12-26 | Pedido de Eduar para la **parte B** de la interfaz del pomodoro. **Alarma** al terminar el trabajo y **otra distinta** al terminar el descanso: se repite hasta que el usuario responda, máximo 30 s, suena en **una sola pestaña** y no suena si el usuario pulsó «Terminar». **Sonidos propios** del proyecto (sin CDN ni archivos de terceros). **Volumen, «Silenciar» y «Probar sonido»**, guardados en el navegador. Si el navegador bloquea el sonido (por ejemplo, después de recargar), la barra lo dice y ofrece «Activar sonido». **«Iniciar descanso»** (corto o largo según el ciclo) y, al terminar, **«Iniciar otro pomodoro»**; nada arranca solo. **Aviso del sistema** con permiso pedido solo al pulsar «Activar avisos». **Cuenta regresiva en el título** de la pestaña. La alarma suena a tiempo con la pestaña más de 5 min en segundo plano. El aviso dentro de la página sale siempre. Se modifican RF-49 y RN-10; nuevos RF-52 y RNF-24 | RF-49, RF-52 (nuevo), RN-10, RNF-24 (nuevo) |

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
| Pomodoro | Bloque de trabajo dedicado a una sola tarea (25 minutos si no se cambia, RF-50), seguido de un descanso (técnica de Francesco Cirillo). Cada bloque de trabajo se guarda como una **sesión** |
| Sesión de pomodoro | Registro de un bloque de trabajo: tarea, inicio, fin, duración en segundos y resultado (`en_curso`, `completado` o `interrumpido`) |
| Descanso | Pausa después de un pomodoro completado: corto (5 minutos si no se cambia) o largo (15) cuando se cierra el ciclo (RN-12). No se guarda (RN-10) |
| Configuración del pomodoro | Las cuatro cifras de RF-50: trabajo, descanso, descanso largo y «descanso largo cada N pomodoros». Puede ser de la tarea, general del usuario o de fábrica (RN-13) |
| Ciclo | Grupo de N pomodoros completados (4 si no se cambia) que termina en un descanso largo. «Pomodoro 2 de 4» es la posición dentro del ciclo (RN-12) |
| Hoja de tiempos | Registro externo (Excel u otro) donde se anotan las horas dedicadas a cada actividad; se alimenta con la exportación (RF-46) |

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
| RF-13 | El usuario puede ver el detalle de una tarea suya, con el **tiempo invertido** en pomodoros *(modificado en v1.6)* | Usuario registrado | Alta | Dada una tarea del usuario, cuando consulta su id, entonces recibe 200 con todos sus campos, más `tiempo_invertido_segundos` (suma de sus sesiones terminadas, completadas e interrumpidas), `pomodoros_completados` y `pomodoros_interrumpidos`; una tarea sin sesiones trae los tres en `0` |
| RF-14 | El usuario puede editar título, descripción, prioridad, fecha de inicio y fecha fin estimada de una tarea suya *(modificado en v1.4)* | Usuario registrado | Alta | Dada una tarea del usuario, cuando la edita con datos válidos, entonces recibe 200 con la tarea actualizada y los cambios persisten; los campos que no envía no cambian |
| RF-15 | El usuario puede marcar una tarea como completada o pendiente. Al completarla se registra automáticamente la fecha y hora real de cierre; al reabrirla se borra *(modificado en v1.4)* | Usuario registrado | Alta | Dada una tarea pendiente, cuando envía `PATCH` con `{"completada": true}`, entonces recibe 200 con `completada: true` y `completada_en` con la fecha y hora actual; con `false` vuelve a pendiente y `completada_en` queda en `null` |
| RF-16 | El usuario puede eliminar una tarea suya. La eliminación es **lógica**: la tarea pasa a estado inactivo, deja de mostrarse y no se puede restaurar desde la aplicación en la versión 1 *(modificado en v1.3)* | Usuario registrado | Alta | Dada una tarea del usuario, cuando la elimina, entonces recibe 200, la tarea deja de aparecer en la lista y en los conteos, y verla, editarla o eliminarla de nuevo responde 404. En la base de datos el registro sigue existiendo con `estado = 'inactivo'` (RN-04) y sus sesiones de pomodoro se conservan (RN-11) |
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
| RF-37 | Botón para **mostrar u ocultar la contraseña** en el inicio de sesión y en el registro *(nuevo en v1.7; sin `aria-pressed` desde v1.8)* | Visitante | Media | Dado el campo de contraseña con texto escrito, cuando el visitante pulsa el botón del ojo (con el ratón, con el dedo, o con Tab y luego Enter o Espacio), entonces la contraseña se ve en claro y el `aria-label` del botón cambia de «Mostrar contraseña» a «Ocultar contraseña»; al pulsarlo otra vez se oculta y vuelve a «Mostrar contraseña». El botón no usa `aria-pressed`: el cambio de nombre ya dice lo que hará. El texto escrito no se borra, el cursor no salta y el foco sigue en el botón. El botón mide al menos 44 × 44 px. Al enviar el formulario, la contraseña vuelve a ocultarse |
| RF-38 | **Cerrar un modal con un clic por fuera** (en el fondo oscuro), con la misma regla en todos los modales de la app *(nuevo en v1.9)* | Usuario registrado | Media | Dado «Más detalles» abierto, cuando el usuario pulsa fuera del modal, entonces se cierra. Dada una **confirmación** («¿Seguro que quieres eliminar…?», «¿Terminar el pomodoro?»), el clic por fuera equivale a «Cancelar»: se cierra y **nunca** ejecuta la acción. Dado un **formulario** (nueva tarea, editar, «Tomar tiempo») **sin cambios**, se cierra; **con cambios** (algún campo distinto de como se abrió, o «Restablecer valores» pulsado), no se cierra, para no perder lo escrito. El clic debe **empezar y terminar fuera** del modal: si el usuario selecciona texto dentro del modal y suelta el ratón afuera, no se cierra; tampoco con el botón derecho ni con un clic que empieza afuera y termina adentro. Al cerrar, el foco vuelve al botón que abrió el modal. ✕, «Cancelar» y Esc siguen igual que antes (Esc cierra también un formulario con cambios). Un aviso que el usuario debe atender, como «Pomodoro completado», se cierra igual que «Más detalles» |

### 3.5 Pomodoro (módulo POMO, iteración 11) *(nuevo en v1.6)*

Duraciones **configurables** desde la versión 1.8 (RF-50, RF-51, RN-13). Valores de fábrica: **25 min** de trabajo (1500 s), **5 min** de descanso y **15 min** de descanso largo cada **4** pomodoros completados (RN-12). Los criterios de este módulo usan los valores de fábrica salvo que digan otra cosa. No hay pausa: para detenerse se termina el pomodoro y se inicia otro. **No hay inicio automático:** el descanso y el siguiente pomodoro siempre los empieza el usuario. Todas las fechas y horas son de Colombia (RNF-23).

| ID | Requisito | Rol | Prioridad | Criterio de aceptación |
|---|---|---|---|---|
| RF-40 | El usuario puede **iniciar un pomodoro** en una tarea suya pendiente. El servidor guarda la hora de inicio con su propio reloj; el cliente no la envía | Usuario registrado | Alta | Dada una tarea pendiente, cuando inicia un pomodoro, entonces recibe 201 con la sesión en curso (`inicio`, `fin_planeado`, `segundos_restantes` = 1500 con los valores de fábrica, o 3000 si la tarea tiene 50 min de trabajo) y la fila queda con `resultado = 'en_curso'` y la copia de la configuración que aplicaba (RN-13). Si la tarea está completada recibe 409 «Esta tarea ya está completada. Reábrela para trabajar en ella.»; si no es suya, está eliminada o no existe, 404 |
| RF-41 | Solo puede haber **un pomodoro activo por usuario**, aunque tenga varias pestañas o dispositivos abiertos (RN-08) | Usuario registrado | Alta | Dado un usuario con un pomodoro en curso, cuando intenta iniciar otro (en la misma tarea o en otra, desde cualquier pestaña), entonces recibe 409 «Ya tienes un pomodoro en curso en «Pagar arriendo».» y no se crea una segunda sesión. Dos peticiones de inicio simultáneas crean una sola sesión |
| RF-42 | El usuario puede **consultar su pomodoro activo**, para recuperar el temporizador al recargar la página, abrir otra pestaña o volver a iniciar sesión | Usuario registrado | Alta | Dado un pomodoro iniciado hace 10 min, cuando consulta el activo, entonces recibe 200 con la tarea, `inicio`, `fin_planeado`, `segundos_restantes` ≈ 900 y la hora del servidor (`ahora`). Sin pomodoro activo recibe 200 con `datos: null` |
| RF-43 | Un pomodoro cuyo tiempo ya venció se **cierra solo** con la duración planeada, nunca con más, la próxima vez que el servidor lee los pomodoros del usuario (RN-09) | Usuario registrado | Alta | Dado un pomodoro iniciado hace 3 horas (se cerró la pestaña o venció la sesión), cuando el usuario vuelve a entrar, entonces el pomodoro queda `completado` con `duracion_segundos = 1500` y `fin = inicio + 25 min` (con la configuración de fábrica; con 50 min de trabajo, 3000 s y 50 min), y la interfaz avisa «Tu pomodoro en «Pagar arriendo» terminó mientras no estabas. Se guardaron 25 min.» con los minutos de esa sesión |
| RF-44 | El usuario puede **terminar** su pomodoro antes de tiempo. El servidor calcula la duración en segundos: queda `interrumpido` si no llegó a la duración planeada de esa sesión (25 min de fábrica) y `completado` si llegó *(modificado en v1.8)* | Usuario registrado | Alta | Dado un pomodoro iniciado hace 6 min 18 s, cuando lo termina, entonces recibe 200 con `resultado: "interrumpido"` y `duracion_segundos` = 378 (± 1 s). Terminar uno que ya terminó responde 409; el de otro usuario, 404 |
| RF-45 | Si la sesión (JWT) vence durante un pomodoro, **el tiempo no se pierde**: el pomodoro sigue guardado en el servidor y se recupera al iniciar sesión de nuevo | Usuario registrado | Alta | Dado un pomodoro en curso, cuando la cookie vence y el usuario vuelve a iniciar sesión antes de los 25 min, entonces el temporizador sigue con el tiempo restante correcto; si vuelve después, se aplica RF-43 |
| RF-46 | El usuario puede **exportar sus sesiones** terminadas de un rango de fechas a **CSV** o **JSON**, para su hoja de tiempos | Usuario registrado | Alta | Dadas 12 sesiones entre el 1 y el 21 de diciembre, cuando exporta ese rango en CSV, entonces descarga `tiempos-2026-12-01-a-2026-12-21.csv` con el encabezado y 12 filas; en JSON, el mismo contenido como lista de objetos. Solo salen sus sesiones, nunca las de otro usuario ni la que está en curso. Sin fechas: el mes actual. `desde` y `hasta` son días de Colombia: una sesión iniciada el 21 de diciembre a las 11:30 p. m. sale en el rango que termina el 21, no en el del 22. `desde` posterior a `hasta`, una fecha inválida o más de 366 días: 400. Antes de exportar se cierran los pomodoros vencidos (RN-09), así que un pomodoro abandonado sale con sus 25 min |
| RF-47 | El usuario puede **consultar el resumen** de sus sesiones de un rango (cantidad y tiempo total), para saber qué va a exportar | Usuario registrado | Media | Dado el rango del RF-46, cuando lo consulta, entonces recibe 200 con las sesiones paginadas, `meta.total` = 12 y `meta.total_segundos` con la suma (con los vencidos ya cerrados, RN-09) |
| RF-48 | Interfaz: botón visible **«Tomar tiempo»** (icono de cronómetro y texto) en cada tarea pendiente de la lista, sin abrir el menú: en escritorio, junto al ⋮ en la columna Opciones (sin agregar columnas); en móvil, dentro de la tarjeta. «Tomar tiempo» sigue también en el menú ⋮ y en «Más detalles», y en los tres sitios abre el modal «Tomar tiempo» (RF-50). Mientras corre, una **barra del pomodoro** visible en toda la lista con la tarea, el tiempo restante, el avance y el botón «Terminar». El título de la pestaña muestra la cuenta regresiva *(modificado en v1.7: botón visible; en v1.8: «Tomar tiempo» y el modal)* | Usuario registrado | Alta | Dada una tarea pendiente sin pomodoro en curso, entonces su fila o tarjeta muestra «Tomar tiempo», de al menos 44 px de alto, y al pulsarlo se abre el modal «Tomar tiempo» sin abrir el menú (la columna Opciones se ensancha, sin agregar otra); las tareas completadas no lo muestran. Dado un pomodoro en curso, entonces en su tarea el botón se reemplaza por el tiempo restante («18:42», que lleva a la barra), y en las demás tareas pendientes «Tomar tiempo» queda deshabilitado e indica el motivo: en móvil, el texto «Ya tienes uno en curso» junto al botón; en escritorio, «Ya tienes un pomodoro en curso en «Pagar arriendo».» al pasar el ratón, al recibir el foco o al pulsarlo, y siempre para el lector de pantalla (`aria-describedby`). El botón deshabilitado se puede alcanzar con Tab. La barra se ve sobre el botón «Nueva tarea» (que sigue visible), el título de la pestaña dice «18:42 · Tareas» y «Tomar tiempo» aparece deshabilitado en el menú ⋮ de las demás tareas con el texto «Ya tienes uno en curso». «Terminar» antes de tiempo pide confirmación con los minutos que se guardarán. Los filtros y «Ordenar por» siguen visibles. En una pantalla de 360 × 640, al llegar al final de la lista la última tarea y la paginación se ven completas por encima de la barra y de «Nueva tarea», y lo que recibe el foco con Tab nunca queda tapado |
| RF-49 | Al **terminar** un pomodoro o un descanso, el aviso se ve **dentro de la página siempre**, aunque no haya permiso de notificaciones o falle el sonido. Además suena una **alarma** (una para el fin del trabajo y otra distinta para el fin del descanso) y, si el usuario dio permiso, llega un **aviso del sistema** *(modificado en v1.10)* | Usuario registrado | Alta | Dado un pomodoro que llega a 0, entonces aparece el aviso «Pomodoro completado» con «25 min en «Pagar arriendo». Llevas 2 de 4 para el descanso largo.» (`role="alertdialog"`) y los botones «Iniciar descanso (5 min)» y «Ahora no», aunque el permiso de notificaciones esté denegado y el audio bloqueado. Al completar el 4.º del ciclo dice «Llevas 4 de 4 para el descanso largo», ofrece «Iniciar descanso largo (15 min)» y el siguiente pomodoro es «1 de 4» (RN-12). Los minutos, el «N de M» y la duración del descanso salen de la copia guardada en la sesión (RN-13): con 50, 10, 20 y 3, «50 min en «Pagar arriendo». Llevas 1 de 3…» e «Iniciar descanso (10 min)». El descanso nunca empieza solo. *(v1.10)* Al pulsar «Iniciar descanso», la barra pasa a «Descanso · 5 min» (o «Descanso largo · 15 min») con la cuenta regresiva y «Saltar descanso»; al llegar a 0 aparece «Descanso terminado» («Se acabó tu descanso de 5 min. ¿Sigues con «Pagar arriendo»?») con «Iniciar otro pomodoro» (en la misma tarea, con sus valores) y «Ahora no»; el pomodoro nuevo tampoco empieza solo. **Alarma:** se repite cada 3 s hasta que el usuario responda el aviso (botón, Esc o clic por fuera, en cualquier pestaña), como máximo 30 s; no suena si el pomodoro terminó porque el usuario pulsó «Terminar», ni al saltar el descanso. Con dos pestañas abiertas suena **una sola** y responder en cualquiera la calla en todas. Si el navegador bloquea el sonido porque no hubo un clic (por ejemplo, después de recargar), la barra muestra «Sonido bloqueado» y el botón «Activar sonido» (cualquier clic o tecla en la página también lo activa). **Aviso del sistema:** el permiso se pide solo al pulsar «Activar avisos» (en la barra mientras esté sin decidir, o en «Sonido y avisos»), nunca al abrir la página; el aviso sale una sola vez aunque haya dos pestañas, se queda hasta que el usuario lo atienda, al pulsarlo trae la pestaña al frente y se cierra al responder en la página. Si el permiso está denegado, el sonido falla o el navegador no los admite, el aviso dentro de la página sale igual |
| RF-50 | Modal **«Tomar tiempo»** *(nuevo en v1.8)*: al pulsar «Tomar tiempo» (lista, menú ⋮ o detalle) se abre con la configuración que aplica a la tarea (RN-13) y dice de dónde viene («Valores de esta tarea», «Tus valores generales» o «Valores de fábrica»). Campos: **Trabajo** (minutos, de 1 a 120), **Descanso** (de 1 a 60), **Descanso largo** (de 1 a 60) y **Descanso largo cada** (pomodoros, de 2 a 10), cada uno con su help text y validación en tiempo real. Botones: «Cancelar» y «Iniciar pomodoro» | Usuario registrado | Alta | Dada una tarea pendiente sin pomodoro en curso, cuando el usuario abre el modal, entonces ve 25, 5, 15 y 4 (o los valores guardados) y **el foco está en «Iniciar pomodoro»**, así que Enter empieza el pomodoro sin tocar nada más. Si escribe 0, 121, 2,5 o deja un campo vacío, el campo muestra «Escribe un número entero de 1 a 120.» (con icono y `aria-invalid`) mientras escribe, e «Iniciar pomodoro» queda deshabilitado hasta corregirlo. Si el navegador se salta la validación, el servidor responde 400 con el error en ese campo y no crea la sesión. Esc o «Cancelar» cierran sin guardar nada y devuelven el foco al botón que lo abrió. **En móvil** (hoja inferior), el contenido se desplaza dentro del modal y «Iniciar pomodoro» y «Cancelar» quedan **siempre visibles abajo**, también en una pantalla de 360 × 640 y con el teclado del celular abierto: el campo que tiene el foco nunca queda tapado por los botones ni por el teclado |
| RF-51 | **Guardar la configuración** *(nuevo en v1.8)*: si el usuario cambió algún valor, el modal muestra «Guardar los cambios en» con dos opciones: **«Solo esta tarea»** (marcada por defecto) y **«Todas mis tareas»**. El botón **«Restablecer valores»** depende de la tarea y su texto dice a cuáles vuelve: si la tarea **tiene valores propios**, pone en el formulario los **generales** del usuario (o los de fábrica, si no tiene generales), con «Vuelve a tus valores generales: 30, 5, 15 y 4.», y al iniciar la tarea deja de tener valores propios; si **no tiene**, pone los **de fábrica**, con «Vuelve a los de fábrica: 25, 5, 15 y 4.». Los valores se guardan solo al pulsar «Iniciar pomodoro», en la misma operación que lo inicia | Usuario registrado | Alta | Dado el modal con «Trabajo» cambiado a 50 y «Solo esta tarea», cuando pulsa «Iniciar pomodoro», entonces la sesión dura 3000 s y esa tarea abre el modal con 50 la próxima vez, mientras las demás siguen con sus valores. Con «Todas mis tareas», los valores pasan a ser los generales del usuario: las tareas sin valores propios (y la tarea desde la que se abrió) los usan; las que tienen valores propios los conservan. Dada una tarea con valores propios (40, 10, 20 y 3) y generales 30, 5, 15 y 4, cuando pulsa «Restablecer valores» e «Iniciar pomodoro», entonces la sesión dura 1800 s, las cuatro columnas de la tarea quedan vacías y la próxima vez el modal dice «Tus valores generales». «Restablecer valores» no guarda nada si se cierra el modal sin iniciar, y está deshabilitado si no hay nada que restablecer. Si el inicio falla (por ejemplo, 409 porque otra pestaña ya empezó uno), no se guarda ningún valor. Cambiar los valores con un pomodoro en curso no cambia su fin planeado ni las sesiones ya guardadas (RN-13) |
| RF-52 | **Sonido y avisos** *(nuevo en v1.10)*: un modal, que se abre desde el botón de altavoz de la cabecera o de la barra del pomodoro, con el **volumen** de las alarmas (de 0 a 100 %, de 5 en 5), **«Silenciar las alarmas»**, **«Probar sonido»** (fin del trabajo y fin del descanso) y el estado de los **avisos del sistema** con «Activar avisos» mientras el permiso esté sin decidir. Lo elegido se aplica al instante y se guarda **en este navegador** (no en la cuenta). Los sonidos son **propios del proyecto**: se generan con un script del repositorio, sin CDN ni archivos con derechos de terceros | Usuario registrado | Media | Dado el modal abierto, cuando el usuario baja el volumen a 40 %, entonces la siguiente alarma suena más bajo y al recargar la página sigue en 40 %; en otra pestaña abierta cambia también. Con «Silenciar» marcado, las alarmas no suenan y el modal dice «Las alarmas están silenciadas. El aviso en pantalla sale igual.»; el botón de la barra se lee «Sonido y avisos (alarmas silenciadas)». «Probar sonido» suena una vez con el volumen elegido. Con permiso denegado, dice cómo permitirlo desde el candado de la barra de direcciones. Todo se maneja con teclado (el volumen con las flechas) y el clic por fuera lo cierra (RF-38) |

## 4. Reglas del negocio

| ID | Regla |
|---|---|
| RN-01 | Cada tarea pertenece a un solo usuario, y solo ese usuario puede verla o modificarla. Para cualquier otro, la tarea "no existe" (RF-17) |
| RN-02 | Un correo solo puede tener una cuenta (RF-02). El correo se guarda **en minúsculas y sin espacios**, para que `Ana@Correo.com` y `ana@correo.com` se detecten como el mismo (estándar de BD §1.1). El formulario de registro avisa en tiempo real si el formato es inválido; la unicidad se confirma al enviarlo |
| RN-03 | Toda tarea nueva se crea **pendiente** y, si no se indica prioridad, con prioridad **media** (RF-10, RF-22) |
| RN-04 | Eliminación **lógica** de tareas (RF-16, ADR-010): "eliminar" cambia `estado` a `inactivo`. Las tareas inactivas no aparecen en ninguna consulta del usuario y responden 404. **Nadie puede restaurarlas** desde la aplicación en la versión 1 |
| RN-05 | Una tarea es **vencida** si está pendiente y su fecha fin estimada es anterior a la fecha de hoy en Colombia. Una tarea sin fecha fin estimada nunca vence. Una tarea con fecha fin **hoy** todavía no está vencida. La API lo calcula y lo entrega en el campo `vencida` *(modificada en v1.4, ADR-013)* |
| RN-06 | El **cierre real** de una tarea es el momento en que se marca como completada: el servidor guarda esa fecha y hora en `completada_en` (el cliente no puede enviarla). Si la tarea se reabre, el cierre se borra *(nueva en v1.4, ADR-013)* |
| RN-07 | **El tiempo lo mide el servidor** *(nueva en v1.6, ADR-019; modificada en v1.8)*. El inicio, el fin y la duración en segundos salen del reloj del servidor; el navegador solo muestra la cuenta regresiva. No se acepta ninguna hora ni duración en segundos enviada por el cliente: solo la configuración en minutos de RF-51, que el servidor valida. La duración guardada nunca supera la planeada de esa sesión (1500 s de fábrica) |
| RN-08 | **Un solo pomodoro activo por usuario** *(nueva en v1.6)*. Lo garantiza la base de datos (índice único sobre los pomodoros en curso), no solo el código, para que dos pestañas que inician a la vez no creen dos |
| RN-09 | **Cierre del pomodoro vencido** *(nueva en v1.6, ADR-019)*. Un pomodoro `en_curso` que pasó su duración planeada (la copia guardada en la sesión, 25 min de fábrica) se cierra como `completado`, con `fin = inicio + duración planeada` y `duracion_segundos` = la planeada (1500 de fábrica), *(modificada en v1.8)* antes de cualquier lectura o escritura de pomodoros de ese usuario: consultar el activo, iniciar, terminar, resumen, exportar y **ver el detalle de una tarea** (el tiempo invertido ya incluye ese pomodoro). Así no importa si el usuario cerró la pestaña, perdió la red o se le venció la sesión |
| RN-10 | **Los descansos no se guardan** *(nueva en v1.6; ampliada en v1.10)*. Solo cuentan los bloques de trabajo. El descanso corre en el navegador con el reloj del equipo; su hora de fin se guarda en `localStorage`, así que se recupera al recargar y lo ven las demás pestañas. Si terminó con la página cerrada, al volver sale «Tu descanso terminó mientras no estabas.». Saltar un descanso no cambia el ciclo (RN-12). Al cerrar sesión se borra. Iniciar un pomodoro (en esta u otra pestaña) termina el descanso sin alarma |
| RN-11 | **Eliminar o completar una tarea no borra sus tiempos** *(nueva en v1.6)*. Las sesiones se conservan con la eliminación lógica de la tarea y salen en la exportación con «Estado de la tarea: Eliminada». Si la tarea tiene el pomodoro en curso al eliminarla o completarla, ese pomodoro se termina en la misma operación con la regla del RF-44, y la interfaz avisa los minutos guardados: “«Pagar arriendo» eliminada. Se guardaron los 12 min de su pomodoro.” o “«Pagar arriendo» completada. Se guardaron los 12 min de su pomodoro.” |
| RN-12 | **Ciclo del descanso largo** *(nueva en v1.6; modificada en v1.8 con la opción A de PA-15, ADR-021)*. El servidor calcula la posición con un **contador del usuario y del día** (de Colombia), sin guardar nada extra: recorre en orden de inicio los pomodoros **completados** del día; cada uno suma 1 y, si el contador llega al ciclo **de esa sesión** (o lo pasa), ese pomodoro da **descanso largo** (el de esa sesión) y el contador vuelve a 0; si no, da descanso corto. El pomodoro en curso es el número `mín(contador + 1, su ciclo)` de `su ciclo`. Con los valores de fábrica es lo mismo que antes: con 3 completados hoy, el que corre es el 4 de 4; al completarlo toca descanso largo y el siguiente es el 1 de 4. El conteo **vuelve a 1 después del descanso largo** y **se reinicia al cambiar el día** (medianoche de Colombia). Los interrumpidos no suman ni reinician. Un pomodoro que empieza a las 11:50 p. m. cuenta para el día en que empezó. **Dos tareas con ciclos distintos** (ciclo 4 y ciclo 2): 2 completados en la de ciclo 4 llevan el contador a 2; el siguiente, en la de ciclo 2, se ve como «2 de 2» y al completarse da descanso largo y deja el contador en 0 |
| RN-13 | **Prioridad y copia de la configuración** *(nueva en v1.8, ADR-021)*. Al iniciar, el servidor usa la configuración de la **tarea**; si la tarea no tiene, la **general del usuario**; si tampoco, la **de fábrica** (25, 5, 15 y 4). Las cuatro cifras van siempre juntas: nunca se mezclan valores de dos niveles. La sesión guarda una **copia** de las cuatro, y el cierre (RN-09), el terminar (RF-44), el ciclo (RN-12) y el descanso usan esa copia. Por eso cambiar la configuración **no afecta el pomodoro en curso ni las sesiones guardadas** |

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
| RNF-21 | Seguridad / integridad | La exportación CSV va en **UTF-8 con BOM** (las tildes se ven bien al abrirla con doble clic en Excel), con separador `;`, y **protegida contra inyección de fórmulas**: todo texto que empiece por `=`, `+`, `-`, `@`, tabulador o retorno de carro se antepone con un apóstrofo `'` (OWASP, «CSV Injection») *(nuevo en v1.6, ADR-020)* | Prueba automática: una tarea titulada `=HYPERLINK("http://x")` sale en el CSV como `"'=HYPERLINK(""http://x"")"`; el archivo empieza por los bytes `EF BB BF` y «Diseño» se lee bien en Excel |
| RNF-22 | Exactitud | El temporizador del navegador no se atrasa aunque la pestaña quede en segundo plano: calcula el tiempo restante desde `fin_planeado` y la diferencia con el reloj del servidor, no contando segundos *(nuevo en v1.6)* | Con la pestaña en segundo plano 10 min, al volver el tiempo restante coincide con el del servidor (± 1 s) |
| RNF-23 | Exactitud | **Todo en hora de Colombia (UTC−5)**: inicio y fin de las sesiones, los días de `desde` y `hasta`, el ciclo del día (RN-12) y las horas del CSV y del JSON. El resultado no cambia si el servidor de la base de datos o el sistema operativo del servidor están en UTC u otra zona *(nuevo en v1.6)* | Prueba automática con el proceso de Node en `TZ=UTC` (y en otra zona lejana): la conexión a la base informa `time_zone = '-05:00'`, `NOW()` va 5 horas detrás de `UTC_TIMESTAMP()`, y una sesión de las 11:30 p. m. del 21 de diciembre sale en el CSV como `2026-12-21;23:30:00` y en el rango del 21, no en el del 22 |
| RNF-24 | Exactitud | **La alarma suena a tiempo en segundo plano** *(nuevo en v1.10)*: aunque el navegador frene los temporizadores de una pestaña oculta (Chrome los lleva a uno por minuto después de 5 min), la alarma, el aviso del sistema y la cuenta del título siguen a tiempo | Con dos pestañas de Tareas ocultas más de 5 min, la alarma del fin del trabajo empieza a más tardar 2 s después de `fin_planeado` (el servidor confirma el cierre) y la del descanso a más tardar 1 s después de su fin; suena una sola pestaña y sale un solo aviso del sistema. Un `setInterval` de control en la misma página muestra que el navegador sí estaba frenando los temporizadores |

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
| Iniciar, terminar y consultar **sus** pomodoros; exportar **sus** tiempos | No | Sí |
| Ver, terminar o exportar pomodoros **de otro** usuario | No | No (responde 404 o no salen) |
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
| POST | `/api/v1/tareas/{uuid}/pomodoros` | Iniciar un pomodoro en la tarea | Sí | RF-40, RF-41 |
| GET | `/api/v1/pomodoros/activo` | Pomodoro en curso del usuario (o `null`) | Sí | RF-42, RF-43, RF-45 |
| POST | `/api/v1/pomodoros/{uuid}/terminar` | Terminar el pomodoro | Sí | RF-44 |
| GET | `/api/v1/tareas/{uuid}/configuracion-pomodoro` | Configuración que aplica a la tarea, de dónde viene (tarea, general o fábrica) y los límites *(nuevo en v1.8)* | Sí | RF-50, RN-13 |
| GET | `/api/v1/pomodoros?desde=&hasta=&pagina=&por_pagina=` | Sesiones terminadas de un rango, con resumen | Sí | RF-47 |
| GET | `/api/v1/pomodoros/exportar?formato=&desde=&hasta=` | Descargar las sesiones en `csv` o `json` (archivo) | Sí | RF-46, RNF-21 |
| GET | `/api/v1/salud` | Verificar que el servicio está en línea | No | — (operación) |

El detalle de cada endpoint está en `api.md`, y el diseño, en `03-sdd.md` §5.

### 7.2 Interfaz de usuario
Las pantallas, colores, tipografía y componentes están definidos en `04-guia-diseno.md` (pantallas P-01 a P-08; el pomodoro, P-09 a P-11; el botón «Iniciar» visible en la lista y el de mostrar la contraseña, desde la versión 1.11 de la guía).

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
| RF-13 (tiempo invertido), RF-16 (tiempos conservados), RF-37, RF-38, RF-40 a RF-52, RN-07 a RN-13, RNF-21 a RNF-24 | 11 |

La trazabilidad hacia tablas y rutas está en `03-sdd.md` §14.

## 9. Preguntas abiertas

| ID | Pregunta | Opciones | Afecta |
|---|---|---|---|
| ~~PA-01~~ | ~~Eliminación de tareas~~ | **Resuelta (2026-12-09):** eliminación lógica, sin restaurar en la v1 → ADR-010 | RF-16, RN-04 |
| ~~PA-04~~ | ~~Auditoría y registro de accesos~~ | **Resuelta (2026-12-09):** solo `log_accesos`; `auditoria` como excepción → ADR-012 | RNF-19 |
| PA-08 | **Disponibilidad.** ¿Hay una meta (p. ej. "la app responde el 99 % del mes") o basta con lo que dé el plan de Hostinger? | Meta medible o "sin compromiso, proyecto de portafolio" | Nuevo RNF |
| ~~PA-11~~ | ~~Orden y vencimiento~~ | **Resuelta (2026-12-09):** fecha de inicio obligatoria, fecha fin estimada opcional y cierre real al completar → ADR-013 | RF-18, RN-05, RN-06 |
| ~~PA-14~~ | ~~Buscador y orden por columna~~ (de `04-guia-diseno.md`) | **Resuelta (2026-12-15, Eduar):** se ajusta al estándar; nuevos RF-25, RF-26 y RF-36 | RF-11, RF-18 |
| ~~PA-15~~ | ~~Ciclo con tareas de ciclos distintos~~ | **Resuelta (2026-12-24, Eduar): opción A**, un contador del usuario y del día con el ciclo de cada sesión (RN-12, ADR-021). Se descartaron B (un contador por tarea) y C (el ciclo solo general) | RN-12, RF-50 |

PA-02 (resuelta → ADR-011) y PA-13 (resuelta → ADR-014) están en `03-sdd.md` §15. PA-12 (longitud máxima de la contraseña) se resolvió con el estándar de backend §4: RF-03.
