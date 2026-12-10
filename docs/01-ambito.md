# Documento de Ámbito (Alcance) — task-manager-web

**Versión:** 1.1
**Fecha:** 5 de diciembre de 2026
**Responsable:** Eduar Corrales

---

## 1. Descripción del proyecto

`task-manager-web` es una aplicación web para gestionar tareas personales: crear, consultar, editar, marcar como completadas y eliminar tareas. Cada usuario tiene su cuenta y solo ve sus propias tareas.

Es un **proyecto de aprendizaje con calidad de portafolio**. Su objetivo principal es aprender Node.js recorriendo el ciclo completo de un desarrollo real: local, pruebas, GitHub y producción.

## 2. Objetivos

### 2.1 Objetivo general
Construir y publicar una aplicación web de gestión de tareas con Node.js, Express y MySQL, comprendiendo cada parte de su funcionamiento.

### 2.2 Objetivos específicos
1. Comprender el modelo de ejecución de Node.js (proceso persistente, event loop, asincronía) y compararlo con PHP.
2. Construir una API REST con Express 5 que implemente CRUD completo.
3. Organizar el código con arquitectura MVC.
4. Persistir datos en MySQL/MariaDB con consultas preparadas.
5. Implementar autenticación segura de usuarios.
6. Diseñar la interfaz con una guía de estilo propia y construirla en HTML, CSS y Alpine.js, consumiendo la API con Fetch.
7. Escribir pruebas automáticas de la API.
8. Mantener el código en un repositorio público de GitHub con historial de commits por etapa.
9. Desplegar la aplicación en producción en Hostinger.

## 3. Alcance — lo que SÍ incluye

| Área | Incluye |
|---|---|
| Usuarios | Registro, inicio de sesión, cierre de sesión |
| Tareas | Crear, listar, ver detalle, editar, marcar completada/pendiente, eliminar |
| Organización | Prioridad (baja, media, alta), fecha límite opcional, filtro por estado |
| API | API REST JSON bajo `/api` |
| Diseño | Guía de estilo UI (identidad, colores, tipografía, componentes, design tokens) y mockups de las pantallas |
| Frontend | Interfaz web responsiva en HTML + CSS + Alpine.js + Fetch, servida por el mismo servidor Express |
| Base de datos | MySQL/MariaDB (local en XAMPP, remota en Hostinger) |
| Calidad | Validaciones, manejo centralizado de errores, pruebas automáticas |
| Seguridad | Contraseñas con hash, JWT en cookie httpOnly, variables de entorno, consultas preparadas |
| Entornos | Desarrollo (local) y producción (Hostinger) |
| Documentación | README, Plan, Ámbito, SRS, SDD y Guía de diseño |

## 4. Fuera de alcance — lo que NO incluye (en esta versión)

- Tareas compartidas entre usuarios o equipos.
- Recuperación de contraseña por correo.
- Notificaciones (correo, push, WhatsApp).
- Adjuntar archivos a las tareas.
- Aplicación móvil nativa.
- Frameworks de frontend con compilación (React, Vue, Angular, etc.).
- HTMX y renderizado de HTML en el servidor (ver versión 2).
- ORM (Sequelize, Prisma): se trabaja con SQL directo para entender la base.
- Modo oscuro.
- Contenedores (Docker) y CI/CD avanzado.
- Pagos o planes de suscripción.

### 4.1 Posible versión 2
- Vista alternativa con **HTMX + plantillas en el servidor** (p. ej. EJS), para comparar el enfoque "el servidor devuelve HTML" frente a "API JSON + Fetch".
- Modo oscuro usando los design tokens.
- Recuperación de contraseña por correo.
- Tareas compartidas.

## 5. Entregables

1. Código fuente en `github.com/Eduar1981/task-manager-web` (público).
2. Guía de diseño y mockups de las pantallas.
3. Aplicación funcionando en local.
4. Aplicación funcionando en producción (URL pública en Hostinger).
5. Script SQL de creación de la base de datos.
6. Suite de pruebas automáticas.
7. Documentación: README, Plan de aprendizaje, Ámbito, SRS, SDD y Guía de diseño.

## 6. Supuestos

- Se trabaja en el portátil actual con Windows, VS Code, Git Bash y XAMPP (MySQL/MariaDB).
- Node.js v24.x y Express 5.x.
- Se usa la cuenta de GitHub `Eduar1981`.
- Se usa la cuenta de Hostinger existente, cuyo plan **admite Web Apps Node.js** (confirmado el 5 dic 2026).

## 7. Restricciones y riesgos

| Riesgo | Impacto | Mitigación |
|---|---|---|
| ~~El plan de Hostinger no permite Node.js~~ | — | **Resuelto:** el plan lo admite |
| Subir credenciales a GitHub por error (repo público) | Exposición de la BD | `.env` en `.gitignore` desde el primer commit; usar `.env.example` |
| Conflicto de puertos con XAMPP/MAMP u otros procesos | El servidor no arranca | Puerto configurable por variable de entorno; manejar el error de `app.listen` |
| La CSP de `helmet` bloquea Alpine.js | La interfaz no responde | Usar la versión CSP de Alpine o ajustar la política (se decide en la etapa 5B) |
| Avanzar sin entender | Aprendizaje superficial | Verificación obligatoria por etapa |

## 8. Criterios de aceptación del proyecto

- Un usuario puede registrarse, iniciar sesión y gestionar sus tareas desde la URL de producción.
- Ningún usuario puede ver ni modificar tareas de otro.
- La interfaz sigue la guía de diseño y cumple el checklist de accesibilidad.
- `npm test` pasa sin errores.
- El repositorio público no contiene secretos y tiene un README que explica cómo instalarlo y ejecutarlo.
