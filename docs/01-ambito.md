# Ámbito (Alcance) — task-manager-web

| Versión | Fecha | Estado | Autor |
|---|---|---|---|
| 1.6 | 2026-12-24 | En revisión | Eduar Corrales — Shonna Tech |

## Control de versiones

| Versión | Fecha | Cambios | Requisitos afectados |
|---|---|---|---|
| 1.0 | 2026-12-05 | Versión inicial | — |
| 1.1 | 2026-12-05 | Frontend con Alpine.js + Fetch (HTMX pasa a la versión 2); plan de Hostinger confirmado; se agrega la guía de diseño | Alcance de Frontend y Diseño; riesgo de Hostinger resuelto |
| 1.2 | 2026-12-09 | Formato del estándar de documentación: encabezado, control de versiones, sección de usuarios y roles, riesgos con ID y probabilidad, fases enlazadas al plan, preguntas abiertas. Nuevo riesgo R-06 (versión de Node en Hostinger). Nombres de archivo actualizados | R-01 a R-06 |
| 1.3 | 2026-12-09 | API bajo `/api/v1` según el estándar (ADR-011); eliminación lógica (ADR-010) y registro de accesos (ADR-012) incluidos en el alcance; el objetivo 2 indica el número real de endpoints | Alcance: API, Tareas, Seguridad |
| 1.4 | 2026-12-09 | Fechas de la tarea (ADR-013): inicio obligatorio, fin estimada y cierre real. Token CSRF en seguridad (ADR-014). Se agrega el documento de iteraciones (`iteraciones.md`) | Alcance: Organización, Seguridad, Documentación |
| 1.5 | 2026-12-21 | Decisión de Eduar: **pomodoro por tarea** (iteración 11), antes de la documentación final (10) y de publicar (9). Nuevo módulo POMODORO, objetivo 10, fase y riesgo R-07. Las notificaciones del navegador del pomodoro entran al alcance; las de correo, push o WhatsApp siguen fuera | Alcance: POMODORO; objetivos; fuera de alcance; fases; R-07 |
| 1.6 | 2026-12-24 | Decisión de Eduar: las **duraciones del pomodoro son configurables** (trabajo, descanso, descanso largo y cada cuántos pomodoros), por tarea o para todas las tareas del usuario, desde el modal «Tomar tiempo» (ADR-021). Sale de «Fuera de alcance» «cambiar sus duraciones» y entra el **inicio automático**, que no se hará en esta versión | Alcance: POMODORO; fuera de alcance |

---

## 1. Resumen

- **Problema:** se necesita un proyecto real para aprender Node.js de punta a punta (local → pruebas → GitHub → producción).
- **Solución:** `task-manager-web`, una aplicación web para gestionar tareas personales: crear, consultar, editar, completar y eliminar. Cada usuario tiene su cuenta y solo ve sus propias tareas. Desde la iteración 11, cada tarea tiene un **pomodoro** que mide el tiempo real de trabajo y lo exporta a la hoja de tiempos.
- **Para quién:** Eduar Corrales, como aprendizaje y como portafolio. Usuarios finales: cualquier persona registrada.

## 2. Objetivos

### 2.1 Objetivo general
Construir y publicar una aplicación web de gestión de tareas con Node.js, Express y MySQL, entendiendo cómo funciona cada parte.

### 2.2 Objetivos específicos (medibles)
| # | Objetivo | Cómo se mide |
|---|---|---|
| 1 | Entender el modelo de ejecución de Node.js (proceso persistente, event loop, asincronía) y compararlo con PHP | Tabla comparativa del plan explicada con ejemplos propios |
| 2 | Construir una API REST con Express 5 que implemente un CRUD completo | Los 10 endpoints de `02-srs.md` §7.1 responden según `api.md` |
| 3 | Organizar el código con arquitectura MVC | Estructura de `03-sdd.md` §3 aplicada |
| 4 | Guardar los datos en MySQL/MariaDB con consultas preparadas | Las tareas persisten tras reiniciar el servidor; no hay SQL concatenado |
| 5 | Implementar autenticación segura | Cada usuario solo ve y modifica sus tareas (pruebas automáticas) |
| 6 | Diseñar la interfaz con una guía de estilo propia y construirla en HTML, CSS y Alpine.js con Fetch | Pantallas iguales a los mockups aprobados |
| 7 | Escribir pruebas automáticas de la API | `npm test` pasa en verde |
| 8 | Mantener un repositorio público en GitHub con commits por etapa | Historial con al menos un commit por etapa |
| 9 | Desplegar la aplicación en Hostinger | La app funciona en la URL pública con HTTPS |
| 10 | Usar funciones del navegador (temporizadores, Notification API, Web Audio, `BroadcastChannel`, descargas con `Blob`) y dejar que la base garantice reglas (índice único) | El pomodoro cumple RF-40 a RF-49 con sus pruebas automáticas y guiadas |

## 3. Usuarios y roles

| Rol | Quién es | Qué hace en el sistema |
|---|---|---|
| Visitante | Persona sin sesión iniciada | Registrarse o iniciar sesión |
| Usuario registrado | Persona con cuenta y sesión activa | Gestionar únicamente sus propias tareas y cerrar sesión |

No hay rol de administrador en esta versión.

## 4. Alcance (qué SÍ incluye)

| Módulo | Funcionalidades principales |
|---|---|
| AUTH — Usuarios | Registro, inicio de sesión, cierre de sesión, usuario actual |
| TAREAS | Crear, listar (paginado), ver detalle, editar, marcar completada/pendiente, eliminar (eliminación lógica, ADR-010) |
| TAREAS — Organización | Prioridad (baja, media, alta), **fecha de inicio** obligatoria, **fecha fin estimada** opcional, **fecha real de cierre** al completar, aviso de tarea vencida, filtro por estado (ADR-013) |
| API | API REST JSON bajo `/api/v1`, con el formato del estándar de APIs de Shonna Tech (ADR-011) |
| Diseño | Guía de estilo UI (identidad, colores, tipografía, componentes, design tokens) y mockups de las pantallas |
| UI — Frontend | Interfaz web responsiva en HTML + CSS + Alpine.js + Fetch, servida por el mismo servidor Express |
| POMODORO | Pomodoro por tarea con duraciones configurables en el modal «Tomar tiempo» (de fábrica: 25 min de trabajo, descanso de 5 y descanso largo de 15 cada 4 pomodoros), guardadas solo para esa tarea o para todas las del usuario; un solo pomodoro activo por usuario; tiempo medido por el servidor y recuperable al recargar o volver a iniciar sesión; tiempo invertido en el detalle; aviso dentro de la página (y del sistema, si hay permiso); exportación a CSV y JSON para la hoja de tiempos (ADR-019, ADR-020) |
| Base de datos | MySQL/MariaDB (local en XAMPP, remota en Hostinger) |
| Calidad | Validaciones, manejo centralizado de errores, pruebas automáticas |
| Seguridad | Contraseñas con hash, JWT en cookie httpOnly, variables de entorno, consultas preparadas, registro de accesos (ADR-012), token CSRF (ADR-014) |
| Entornos | Desarrollo (local) y producción (Hostinger) |
| Documentación | README, CHANGELOG, Plan, **Iteraciones** (hecho y pendiente por etapa), Ámbito, SRS, SDD, Guía de diseño, API, decisiones (ADR) y registro de despliegues |

## 5. Fuera de alcance (qué NO incluye en esta versión)

- Tareas compartidas entre usuarios o equipos.
- Recuperación de contraseña por correo.
- Notificaciones por correo, push o WhatsApp. *(El aviso del navegador al terminar un pomodoro sí está incluido.)*
- Pausar un pomodoro o guardar los descansos.
- Inicio automático del descanso o del siguiente pomodoro: siempre los empieza el usuario.
- Escribir directo en la hoja de tiempos (conector con credenciales): por ahora se exporta un archivo.
- Adjuntar archivos a las tareas.
- Aplicación móvil nativa.
- Frameworks de frontend con compilación (React, Vue, Angular, etc.).
- HTMX y renderizado de HTML en el servidor (ver versión 2).
- ORM (Sequelize, Prisma): se trabaja con SQL directo para entender la base.
- Modo oscuro.
- Contenedores (Docker) y CI/CD avanzado.
- Pagos o planes de suscripción.
- Restaurar tareas eliminadas (papelera) y auditoría campo por campo de los cambios (ADR-010, ADR-012).
- Rol de administrador.

### 5.1 Posible versión 2
- Vista alternativa con **HTMX + plantillas en el servidor** (p. ej. EJS), para comparar el enfoque "el servidor devuelve HTML" con el de "API JSON + Fetch".
- Modo oscuro usando los design tokens.
- Recuperación de contraseña por correo.
- Tareas compartidas.

## 6. Entregables y fases

Las fases son las etapas de `plan-de-aprendizaje.md` §4.

| Fase (etapas) | Entregables | Fecha |
|---|---|---|
| Base (0–1) | Servidor funcionando, repositorio Git y repo público en GitHub | Por definir (PA-06) |
| API (2–4) | API CRUD con validaciones y arquitectura MVC | Por definir (PA-06) |
| Interfaz (5A–5B) | Guía de diseño y mockups aprobados; frontend funcionando | Por definir (PA-06) |
| Datos y seguridad (6–7) | Script SQL de creación de la BD; autenticación | Por definir (PA-06) |
| Calidad (8) | Suite de pruebas automáticas | Por definir (PA-06) |
| Pomodoro (11) | Pomodoro por tarea, tiempo invertido y exportación de tiempos | Por definir (PA-06) |
| Cierre y producción (10, luego 9) | README y documentación finales; app en la URL pública de Hostinger. Orden decidido por Eduar el 2026-12-21: 11 → 10 → 9 | Por definir (PA-06) |

Entregables finales:
1. Código fuente en `github.com/Eduar1981/task-manager-web` (público).
2. Guía de diseño y mockups de las pantallas.
3. Aplicación funcionando en local.
4. Aplicación funcionando en producción (URL pública en Hostinger).
5. Script SQL de creación de la base de datos.
6. Suite de pruebas automáticas.
7. Documentación: README, CHANGELOG, Plan de aprendizaje, Ámbito, SRS, SDD, Guía de diseño, API y ADR.

## 7. Supuestos y restricciones

**Supuestos**
- Se trabaja en el portátil actual con Windows, VS Code, Git Bash y XAMPP (MySQL/MariaDB).
- Node.js v24.x y Express 5.x.
- Se usa la cuenta de GitHub `Eduar1981`.
- Se usa la cuenta de Hostinger existente, cuyo plan **admite Web Apps Node.js** (confirmado el 2026-12-05).

**Restricciones**
- Sin CDN: librerías, fuentes e iconos van alojados en el proyecto.
- Sin frameworks de frontend que necesiten compilación y sin ORM (decisiones de aprendizaje, ver ADR-002 y ADR-003).
- El repositorio es público: ningún secreto puede quedar en el código ni en el historial.

## 8. Riesgos

| ID | Riesgo | Probabilidad | Impacto | Mitigación |
|---|---|---|---|---|
| R-01 | ~~El plan de Hostinger no permite Node.js~~ | — | — | **Resuelto (2026-12-05):** el plan lo admite |
| R-02 | Subir credenciales a GitHub por error (repo público) | Media | Alto: exposición de la BD | `.env` en `.gitignore` desde el primer commit (hecho); `.env.example` sin valores reales (hecho) |
| R-03 | Conflicto de puertos con XAMPP u otros procesos | Media | Medio: el servidor no arranca | Puerto configurable con `PORT` y aviso claro de `EADDRINUSE` en `server.js` (hecho). Este riesgo ya ocurrió el 2026-12-01 |
| R-04 | La CSP de `helmet` bloquea Alpine.js | Alta | Medio: la interfaz no responde | Usar la versión CSP de Alpine o ajustar la política (se decide en la etapa 5B, ver `03-sdd.md` §6.1) |
| R-05 | Avanzar sin entender | Media | Alto: aprendizaje superficial | Verificación obligatoria por etapa |
| R-06 | Hostinger no ofrece Node.js 24 en la Web App | Baja | Medio: diferencias entre local y producción | Confirmar las versiones disponibles antes de la etapa 9 (PA-05); si no está, desarrollar con la LTS que ofrezca |
| R-07 | La base de Hostinger no admite columnas generadas con índice (necesarias para «un solo pomodoro activo», ADR-019) | Baja | Medio: habría que garantizar la regla de otra forma | MySQL ≥ 5.7 y MariaDB ≥ 10.2 las admiten; se confirma la versión en la iteración 9. Plan B: bloqueo de la fila del usuario (`SELECT … FOR UPDATE`) antes de insertar |

> La probabilidad es una estimación inicial para revisar.

## 9. Criterios de aceptación del proyecto

- Un usuario puede registrarse, iniciar sesión y gestionar sus tareas desde la URL de producción.
- Ningún usuario puede ver ni modificar tareas de otro.
- La interfaz sigue la guía de diseño y cumple el checklist de accesibilidad.
- `npm test` pasa sin errores.
- El repositorio público no contiene secretos y tiene un README que explica cómo instalarlo y ejecutarlo.

## 10. Preguntas abiertas

| ID | Pregunta | Afecta |
|---|---|---|
| PA-05 | ¿Qué versiones de Node.js ofrece hoy la Web App de Hostinger? ¿Está la 24? | R-06, `03-sdd.md` §12.2 |
| PA-06 | ¿Hay fechas objetivo para cada fase, o el avance es libre según el ritmo de aprendizaje? | §6 |
| PA-07 | ¿El Ámbito, el SRS y el SDD se consideran **aprobados** (para marcarlos como "Aprobado") o siguen en revisión? | Estado de todos los documentos |

Las demás preguntas abiertas están en su documento: PA-08 en `02-srs.md`; PA-03 y PA-10 en `04-guia-diseno.md`. Resueltas: PA-01 (ADR-010), PA-02 (ADR-011), PA-04 (ADR-012), PA-09 (ADR-014), PA-11 (ADR-013), PA-12 (RF-03) y PA-13 (ADR-014). La lista completa por etapa está en `iteraciones.md`.
