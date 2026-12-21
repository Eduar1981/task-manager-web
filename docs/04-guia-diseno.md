# Guía de Diseño UI (Guía de estilo + Design Tokens) — task-manager-web

| Versión | Fecha | Estado | Autor |
|---|---|---|---|
| 1.10 | 2026-12-21 | En revisión (P-01 a P-08 aprobadas; pomodoro P-09 a P-11 por aprobar) | Eduar Corrales — Shonna Tech |

**Relacionado con:** `02-srs.md` (RF-30 a RF-35, RNF-09, RNF-10, RNF-15, RNF-16, RNF-18) y `03-sdd.md`
**Estándar base:** skill `estandares-ui-ux-shonna` (patrones UX de Shonna Tech). Esta guía define la **identidad visual** de este proyecto; los **patrones de comportamiento** (tablas, formularios, validación, estados, errores, sin CDN) vienen del estándar. Ver sección 11.

## Control de versiones

| Versión | Fecha | Cambios | Requisitos afectados |
|---|---|---|---|
| 1.0–1.1 | 2026-12-05 | Versión inicial: identidad, paleta índigo, tipografía, tokens, componentes, pantallas P-01 a P-08 | RF-30 a RF-35, RNF-09, RNF-10, RNF-15 |
| 1.2–1.3 | 2026-12-09 | Base de neutros cálidos y acento terracota `#B23A1E` (G-02); logo "T con check" (G-08); "por Shonna Tech" (G-04); error carmesí `#BE123C` + icono de papelera (G-07); wireframes móviles aprobados | RNF-15, RNF-16 |
| 1.4 | 2026-12-09 | Formato del estándar de documentación (encabezado, control de versiones, preguntas abiertas §12). Nombres de archivo actualizados. Los 20 contrastes declarados en §2 se recalcularon con la fórmula WCAG y coinciden. Sin cambios de diseño | — |
| 1.5 | 2026-12-09 | Mockups móviles P-01 a P-08 aprobados (§7.1), hechos en el lienzo de diseño de Claude | RNF-15, RNF-16 |
| 1.6 | 2026-12-09 | **Fechas de la tarea (ADR-013):** la "fecha límite" pasa a ser **fecha fin estimada**; se agregan la **fecha de inicio** (obligatoria, el formulario la trae con la fecha de hoy) y la **fecha de cierre** (se muestra en las tareas completadas). El formulario pasa de 4 a 5 campos. Los mockups P-03, P-05 y P-06 deben ajustarse (§7.1). PA-09 resuelta: la página 403 sí se usa (token CSRF, ADR-014) | RF-10, RF-14, RF-15, RF-23, RN-05, RN-06 |
| 1.7 | 2026-12-15 | Decisiones de Eduar: **PA-03** → tarjetas en móvil y tableta, **tabla desde 1024 px** (cumple el estándar, sin excepción); **PA-10** → "Media" es etiqueta con fondo y "Vencida" es texto con icono de reloj sin fondo; **G-01** → "Tareas". Componente Tabla (§5). Mockups de escritorio de P-01 a P-03 y ajuste de fechas en P-03, P-05 y P-06 (§7.1). Textos del estándar: "Crear tarea", "Sí, eliminar", "Ya no podrás verla ni usarla". Mockups de escritorio y ajustes **aprobados**; **G-03** → Inter local aprobada; **PA-14** → buscador y orden por columna según el estándar (SRS 1.5): componentes Buscador y Ordenar (§5), estado "Sin resultados de la búsqueda" y P-03 con buscador y orden | RF-11, RF-25, RF-26, RF-31 a RF-33, RF-36, RNF-15 |

| 1.8 | 2026-12-15 | **Construcción (5B):** tokens nuevos `--tactil`, `--ancho-buscador` y `--borde-control` (§6). Orden por encabezado: el tercer clic vuelve al orden por defecto (§5). Regla de tokens precisada: colores siempre con tokens; medidas de un solo componente, bordes de 1–2 px y `@media` escritos directamente (§6) | RF-36 |
| 1.9 | 2026-12-19 | Checklist de accesibilidad (§8) verificado en la interfaz real; resultados de Lighthouse | RNF-16 |
| 1.10 | 2026-12-21 | **Pomodoro (iteración 11):** colores del trabajo y del descanso (§2.6); componentes Barra del pomodoro, Aviso al terminar, Confirmar «Terminar», Tiempo invertido y Exportar tiempos (§5); «Iniciar pomodoro» en el menú ⋮ y en Más detalles; orden de tabulación (§5.1); pantallas P-09 a P-11 con mockups móviles **aprobados por Eduar el 2026-12-21** (con sus correcciones: filtros y orden visibles, «Llevas 2 de 4 para el descanso largo», aviso al completar, pie fijo que no tapa la lista a 360 × 640) y mockup de escritorio con el pomodoro en curso, pendiente de aprobar (§7) | RF-13, RF-40 a RF-49, RNF-21 a RNF-23 |

---

## 0. ¿Cómo se llama esto en el mundo del software?

Sí existe, y tiene varios nombres según el alcance:

| Nombre técnico | Qué es | Ejemplo conocido |
|---|---|---|
| **Manual de identidad de marca** (*Brand guidelines / Brand book*) | Logo, colores, tipografía y tono de la **marca** (empresa o producto). Lo usan marketing y diseño | Manual de marca de una empresa |
| **Guía de estilo UI** (*UI Style Guide*) | Cómo se aplican esos elementos en la **interfaz**: colores, tipografía, espaciados, iconos y componentes | Guía de estilo de un producto web |
| **Design tokens** | Los valores de diseño convertidos en **variables reutilizables** en código (`--color-primario`, `--espacio-4`) | Variables CSS en `:root` |
| **UI Kit / Librería de componentes** | Los componentes ya construidos y listos para usar (botones, tarjetas, formularios) | Bootstrap, librerías de Figma |
| **Sistema de diseño** (*Design System*) | Todo lo anterior unido, con reglas, documentación y código. Es el nivel más completo | Material Design (Google), Carbon (IBM) |

Y para las pantallas:

| Nombre | Fidelidad | Para qué sirve |
|---|---|---|
| **Wireframe** | Baja: cajas grises, sin colores | Decidir estructura y qué va en cada pantalla |
| **Mockup** | Alta: con colores, tipografía e iconos reales | Ver cómo se verá exactamente |
| **Prototipo** | Mockup navegable (clics entre pantallas) | Probar el flujo antes de programar |

**Este documento es una Guía de estilo UI con design tokens**, es decir, un sistema de diseño ligero adecuado al tamaño del proyecto. Las secciones 1 a 3 cumplen el papel de manual de identidad del producto.

---

## 1. Identidad del producto

### 1.1 Nombre
- **Nombre técnico (repositorio):** `task-manager-web`
- **Nombre visible en la interfaz (propuesta):** **"Tareas"** — corto, claro, en español.
- Se muestra **"por Shonna Tech"** debajo del logo (login y registro) y en el pie de página (G-04, aprobado el 9 dic 2026).

### 1.2 Personalidad
Clara, ordenada, tranquila y **cálida**. La interfaz debe transmitir **control** y **foco**, no urgencia ni ruido. La base de color es de neutros cálidos (ver 2.0), no de grises azulados.

| Es | No es |
|---|---|
| Limpia y con espacio | Recargada |
| Directa | Técnica o fría |
| Amable | Infantil |

### 1.3 Logo (aprobado el 9 dic 2026)
- **Isotipo:** la letra **"T" de "Tareas" cuyo trazo vertical termina en un check (✓)**, en blanco, dentro de un cuadrado de esquinas redondeadas (radio 25 %) de color primario. Se eligió entre 4 alternativas (check en cuadrado, checklist, check en círculo y T con check) porque es la más propia y no se confunde con la casilla de "completada" de la lista.
- **Trazo base (SVG, viewBox 24×24, línea blanca de 2.8 px, extremos redondeados):** barra `M4 5h11` y vertical con check `M9.5 5v8.5l3 3L20 8`. Es un boceto de concepto: antes de construir la interfaz se afinan proporciones y grosores.
- **Logotipo:** la palabra "Tareas" en Inter, peso 700, color texto principal, a la derecha del isotipo.
- **Versiones:**
  - Completa (isotipo + texto) → barra superior y pantallas de login/registro.
  - Solo isotipo → favicon (32×32 y 16×16) e ícono de app.
- **Área de respeto:** alrededor del logo, un espacio libre mínimo igual a la mitad del alto del isotipo.
- **Tamaño mínimo:** isotipo de 24 px.
- **Formato:** SVG (se escala sin perder calidad y pesa poco).
- **No hacer:** deformar, rotar, cambiar colores fuera de la paleta o poner sobre fondos con poco contraste.

### 1.4 Tono de los textos (microcopy)
- Tratar al usuario de **tú**.
- Frases cortas y con acción clara. Textos visibles siempre con mayúscula inicial y sin códigos internos (`snake_case`).

| Situación | Sí | No |
|---|---|---|
| Lista vacía | "No tienes tareas pendientes. Crea la primera." | "No se encontraron registros." |
| Error de validación | "El título es obligatorio." | "Error 400: campo inválido." |
| Confirmar borrado | "¿Eliminar «Pagar arriendo»? Esta acción no se puede deshacer." | "¿Está seguro?" |
| Éxito | "Tarea creada." | "La operación se completó exitosamente." |
| Error del servidor | "No pudimos guardar la tarea. Intenta de nuevo." | Mostrar el stack trace |

---

## 2. Colores

Contrastes calculados con la fórmula WCAG, contra blanco (`#FFFFFF`) y contra el fondo cálido (`#FAF8F5`). Mínimo exigido: **4.5:1** para texto normal y **3:1** para bordes de controles y textos grandes.

### 2.0 Dirección de color (decidida el 9 dic 2026)

**Base cálida + un solo acento vivo.** Se basa en las tendencias de UI de 2026: neutros y blancos suaves como base (Pantone eligió un blanco, *Cloud Dancer*, como color del año 2026), neutros "elevados" que cansan menos la vista que el blanco puro, regreso de los tonos tierra cálidos y colores saturados usados solo como acento.

- Fondo y superficies: blanco roto cálido en lugar de gris azulado.
- Grises: tono piedra (cálidos) en lugar de grises azulados.
- Color principal: **un solo acento: terracota `#B23A1E`** (opción A, aprobada el 9 dic 2026).

### 2.1 Marca (color principal — aprobado el 9 dic 2026: opción A, terracota)

| Token | Hex | Uso | Sobre blanco | Sobre fondo |
|---|---|---|---|---|
| `--color-primario` | `#B23A1E` | Botones principales, enlaces, foco, logo, filtro activo | 5.97:1 | 5.63:1 |
| `--color-primario-hover` | `#8F2E17` | Hover y estado presionado | 8.17:1 | — |
| `--color-primario-suave` | `#FDF1EC` | Fondos de selección y destacados (texto primario encima: 5.39:1) | — | — |

> **Cómo se separa del color de error (G-07, aprobado el 9 dic 2026):** el rojo de error pasó de `#B91C1C` (tono 0°, a solo 11° del terracota) a **carmesí `#BE123C`** (tono 345°, a 26° del terracota), y el botón **Eliminar** lleva siempre **icono de papelera** además del texto.

Candidatos que se compararon en el lienzo de diseño (P-03 y P-01 en cada color):

| Opción | Hex | Sobre blanco | Sobre fondo `#FAF8F5` | Fondo suave (contraste del texto) | Atención |
|---|---|---|---|---|---|
| A · Terracota (cálido) | `#B23A1E` | 5.97:1 | 5.63:1 | `#FDF1EC` (5.39:1) | Se parecía al rojo de error anterior (`#B91C1C`); resuelto con G-07 |
| B · Verde profundo (natural) | `#166534` | 7.13:1 | 6.73:1 | `#EEF7F0` (6.52:1) | Se parece al verde de éxito (`#047857`): los mensajes de éxito siempre llevan icono y texto |
| C · Índigo sobre base cálida | `#4F46E5` | 6.29:1 | 5.93:1 | `#EEF2FF` (5.62:1) | Contraste frío/cálido; el más distinto de los colores de estado |

### 2.2 Neutros cálidos (aprobados el 9 dic 2026)
| Token | Hex | Uso | Sobre blanco | Sobre fondo |
|---|---|---|---|---|
| `--color-texto` | `#292524` | Texto principal y títulos | 15.17:1 | 14.31:1 |
| `--color-texto-secundario` | `#57534E` | Descripciones y etiquetas | 7.63:1 | 7.20:1 |
| `--color-texto-tenue` | `#78716C` | Fechas, ayudas y **bordes de campos de formulario** | 4.80:1 | 4.53:1 |
| `--color-borde` | `#E7E1D9` | Separadores y bordes de tarjetas (decorativos, no de controles) | 1.30:1 | — |
| `--color-fondo` | `#FAF8F5` | Fondo general de la página (blanco roto cálido) | — | — |
| `--color-superficie` | `#FFFFFF` | Tarjetas, modales, formularios | — | — |
| `--color-neutro-suave` | `#F5F5F4` | Fondo de etiquetas neutras y skeleton | — | — |

> Los bordes de los inputs usan `#78716C` y no `#E7E1D9`, porque un control interactivo necesita al menos 3:1 para distinguirse.

### 2.3 Estados (siempre con texto o icono, nunca solo color)
| Token | Hex | Fondo suave | Contraste texto/fondo suave | Uso |
|---|---|---|---|---|
| `--color-exito` | `#047857` | `#ECFDF5` | 5.21:1 | Tarea completada y confirmaciones |
| `--color-advertencia` | `#B45309` | `#FFFBEB` | 4.84:1 | Fecha fin estimada próxima o vencida |
| `--color-error` | `#BE123C` (carmesí) | `#FFF1F2` | 5.72:1 | Errores y botón eliminar (con icono de papelera). Sobre blanco 6.29:1, sobre fondo 5.93:1 |
| `--color-info` | `#1D4ED8` | `#EFF6FF` | 6.16:1 | Mensajes informativos |

### 2.4 Prioridad de tareas (texto + icono + color)
| Prioridad | Icono | Etiqueta visible | Color |
|---|---|---|---|
| Alta | Flecha hacia arriba (`arrow-up`) | "Alta" | `--color-error` sobre su fondo suave |
| Media | Guion horizontal (`minus`) | "Media" | `--color-advertencia` sobre su fondo suave |
| Baja | Flecha hacia abajo (`arrow-down`) | "Baja" | `--color-texto-secundario` sobre `--color-neutro-suave` `#F5F5F4` (6.99:1) |

Una persona que no distinga colores igual identifica la prioridad por la **palabra** y la **dirección de la flecha**.

### 2.5 Estado de la tarea (sin depender del color)
| Estado | Señales visuales |
|---|---|
| Pendiente | Casilla vacía (cuadrado con borde) + título en texto normal |
| Completada | Casilla con ✓ + título **tachado** + etiqueta de texto "Completada" + opacidad del título al 70 % |
| Vencida | Icono de reloj con signo de exclamación + texto "Vencida" junto a la fecha fin estimada. El dato viene calculado de la API (`vencida`, RN-05) |
| Completada (cierre) | Además de lo anterior: "Cerrada el 9 dic 2026" (fecha real de cierre, `completada_en`, RN-06) en texto secundario |

### 2.6 Pomodoro: trabajo y descanso (iteración 11)
No se agregan colores nuevos: se reutilizan tokens que ya pasaron el contraste.

| Estado | Señales visuales | Color |
|---|---|---|
| Trabajando | Icono de reloj (`timer`) + palabra «Trabajando» + nombre de la tarea + cuenta regresiva | Barra de avance `--color-primario` sobre `--color-borde`; tiempo en `--color-texto` |
| Descanso | Icono de taza (`coffee`) + palabra «Descanso» o «Descanso largo» | Barra de avance `--color-exito` sobre `--color-borde`; fondo de la barra `--color-exito-suave` |
| Completado (aviso) | Icono de check en círculo + «Pomodoro completado» | `--color-exito` |
| Interrumpido (en listas y exportación) | Palabra «Interrumpido» + icono de cuadrado (`square`, el de «detener») | `--color-texto-secundario` |

La cuenta regresiva usa números tabulares (`font-variant-numeric: tabular-nums`) para que no «baile» al cambiar cada segundo.

---

## 3. Tipografía

### 3.1 Fuente
- **Principal:** **Inter** (licencia OFL, gratuita). Muy legible en pantalla y con números claros para fechas.
- **Respaldo:** `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`.
- **Carga:** archivos `.woff2` alojados en `public/fonts/` (sin CDN ni Google Fonts), para que funcione sin internet y no dependa de servicios externos.
- **Pesos usados:** 400 (normal), 500 (medio), 600 (seminegrita), 700 (negrita).

### 3.2 Escala tipográfica
| Token | Tamaño | Alto de línea | Peso | Uso |
|---|---|---|---|---|
| `--texto-xs` | 12 px | 16 px | 500 | Etiquetas de prioridad y metadatos |
| `--texto-sm` | 14 px | 20 px | 400 | Descripciones, fechas, ayudas |
| `--texto-base` | 16 px | 24 px | 400 | Texto general e inputs |
| `--texto-lg` | 20 px | 28 px | 600 | Títulos de tarjeta y de modal |
| `--texto-xl` | 24 px | 32 px | 700 | Título de página |
| `--texto-2xl` | 32 px | 40 px | 700 | Título en login/registro |

Los inputs nunca van por debajo de 16 px (en móviles, un tamaño menor provoca zoom automático).

---

## 4. Forma y espacio

### 4.1 Espaciado (base de 4 px)
| Token | Valor | Uso típico |
|---|---|---|
| `--espacio-1` | 4 px | Entre icono y texto |
| `--espacio-2` | 8 px | Dentro de etiquetas |
| `--espacio-3` | 12 px | Entre elementos de una tarjeta |
| `--espacio-4` | 16 px | Relleno de tarjetas e inputs |
| `--espacio-6` | 24 px | Entre tarjetas y secciones |
| `--espacio-8` | 32 px | Márgenes de página |
| `--espacio-12` | 48 px | Separación de bloques grandes |

### 4.2 Bordes redondeados
| Token | Valor | Uso |
|---|---|---|
| `--radio-sm` | 6 px | Botones, inputs y casillas |
| `--radio-md` | 12 px | Tarjetas y modales |
| `--radio-full` | 9999 px | Etiquetas (*pills*) de prioridad y estado |

### 4.3 Sombras
| Token | Valor | Uso |
|---|---|---|
| `--sombra-sm` | `0 1px 2px rgb(0 0 0 / 0.06)` | Tarjetas en reposo |
| `--sombra-md` | `0 4px 12px rgb(0 0 0 / 0.10)` | Tarjeta en hover, menús |
| `--sombra-lg` | `0 12px 32px rgb(0 0 0 / 0.16)` | Modales |

### 4.4 Iconos
- Librería **Lucide** (código abierto, licencia ISC), en SVG local, trazo de 2 px.
- Tamaños: 16 px junto a texto pequeño y 20 px en botones.
- Todo botón que solo tiene icono lleva `aria-label` (p. ej. "Eliminar tarea").

### 4.5 Rejilla y puntos de quiebre (mobile-first)
El CSS se escribe primero para móvil y se amplía con `min-width`.

| Nombre | Ancho | Comportamiento |
|---|---|---|
| Móvil (base) | 360–639 px | Una columna; botón "+ Nueva tarea" siempre visible (fijo abajo); acciones en menú ⋮ de la tarjeta |
| Tableta | ≥ 640 px | Una columna más ancha; buscador, filtros y "Ordenar por" en línea |
| Laptop | ≥ 1024 px | Contenido centrado con ancho máximo de 960 px. La lista pasa de tarjetas a **tabla** (PA-03); "+ Nueva tarea" sube a la cabecera, junto al título |
| PC | ≥ 1280 px | Igual que laptop, con más aire lateral |

Sin scroll horizontal en ningún ancho (probado desde 320 px).

---

## 5. Componentes

| Componente | Variantes | Reglas |
|---|---|---|
| **Botón** | Primario (relleno primario, texto blanco), Secundario (borde, fondo blanco), Peligro (relleno error, texto blanco **e icono de papelera**), Fantasma (solo texto) | Alto mínimo de 40 px (44 px en móvil). Deshabilitado: opacidad 50 % + cursor no permitido. Al guardar: deshabilitado + spinner + "Guardando…" |
| **Campo de texto** | Normal, enfocado, con error, deshabilitado | Siempre con `<label>` visible y help text debajo. Error: borde de error + icono de alerta + mensaje que explica cómo corregir |
| **Select de prioridad** | — | Opciones con texto "Alta / Media / Baja"; por defecto "Media" |
| **Casilla de completar** | Vacía / marcada | Área clicable de 44×44 px |
| **Tarjeta de tarea** | Pendiente / Completada / Vencida | Título, descripción (máx. 2 líneas), etiqueta de prioridad, fechas ("9 dic → 12 dic": inicio → fin estimada; si no hay fin: "Desde 9 dic") y menú ⋮ (Más detalles, Iniciar pomodoro, Editar, Eliminar; ver «Menú ⋮ de la tarea»). Toda la tarjeta abre "Más detalles", que también muestra la fecha de cierre real |
| **Tabla de tareas** (≥ 1024 px) | Pendiente / Completada / Vencida / Fila con menú abierto | 5 columnas: casilla de completar · Tarea (título + descripción en una línea con «…») · Prioridad · Fechas · Opciones ⋮. Toda la fila abre "Más detalles" (`cursor: pointer`; el clic en la casilla y en ⋮ no abre la fila). Debajo: "Mostrando 1–20 de 45", selector "Por página" 10 / 20 / 50 y "Anterior" / "Siguiente" (paginación del servidor, RF-19). Cargando: filas skeleton con la forma de la tabla. **Orden (RF-26):** los encabezados Tarea, Prioridad y Fechas son botones; el clic ordena por esa columna y el segundo clic invierte la dirección y el tercero vuelve al orden por defecto. La columna activa muestra una flecha ↑ o ↓ y `aria-sort`; las demás, un icono ↕ tenue. Sin columna activa se usa el orden de RF-18 (lo urgente primero) |
| **Buscador** | Vacío / con texto / buscando | Encima de la lista, con lupa y la etiqueta "Buscar tareas". Placeholder: "Buscar por título o descripción". Busca unos 300 ms después de dejar de escribir y vuelve a la página 1; botón ✕ ("Limpiar búsqueda", 44 px) cuando hay texto. Máximo 100 caracteres (RF-25) |
| **Ordenar por** (móvil y tableta) | — | Select junto a los filtros, porque las tarjetas no tienen encabezados: "Más urgentes" (por defecto, RF-18), "Título (A–Z)", "Prioridad (alta primero)", "Fecha fin (más cercana)" |
| **Etiqueta (pill)** | Prioridad, estado | Icono + texto, nunca solo color |
| **Spinner** | En botón / en línea | Para acciones cortas; siempre con texto |
| **Skeleton** | Tarjeta de tarea | Mientras carga la lista; bloques grises con la forma de la tarjeta y texto oculto "Cargando tareas…" para lectores de pantalla |
| **Alerta / Toast** | Éxito, error, info, advertencia | Icono + texto; los toasts desaparecen a los 4 s y se pueden cerrar con un botón "×" que tiene `aria-label` |
| **Modal** | Más detalles / Confirmar eliminación / Formulario | Botón Peligro "Eliminar" a la derecha y "Cancelar" a la izquierda; se cierra con Esc y devuelve el foco |
| **Estado vacío** | Sin tareas / Sin resultados del filtro / Sin resultados de la búsqueda | Icono + mensaje + botón de acción. Búsqueda: "No hay resultados para «texto»" + botón "Limpiar búsqueda" |
| **Barra superior** | — | Logo a la izquierda; nombre del usuario y botón "Cerrar sesión" a la derecha |
| **Filtros** | Todas / Pendientes / Completadas | Botones segmentados; el activo se marca con fondo, **texto en negrita** y `aria-pressed="true"` |
| **Menú ⋮ de la tarea** *(1.10)* | Tarea pendiente / completada / con otro pomodoro en curso | Más detalles · **Iniciar pomodoro** (icono `timer`) · Editar · Eliminar. En una tarea completada no aparece «Iniciar pomodoro». Si ya hay un pomodoro en curso en otra tarea, aparece deshabilitado con la ayuda «Ya tienes uno en curso». En la tarea del pomodoro en curso se cambia por «Ver pomodoro» |
| **Barra del pomodoro** *(1.10)* | Trabajando / Descanso / Descanso terminado | Fija abajo, **encima** del botón «Nueva tarea» en móvil (la acción principal sigue visible, estándar §1); en escritorio, tarjeta fija abajo a la derecha de 360 px. Los filtros y «Ordenar por» siguen visibles: la barra no reemplaza nada de la lista. **Nunca tapa la última tarea:** barra y «Nueva tarea» van en un solo pie fijo cuyo alto real se reserva al final de la lista (+16 px) y en `scroll-padding-bottom`, también a 360 × 640 y con zoom (SDD §2.4). Contenido: icono + «Trabajando · Pomodoro 2 de 4» (el número dentro del ciclo de 4 del día), título de la tarea (una línea con «…»), cuenta regresiva grande «18:42», barra de avance (`role="progressbar"` con `aria-valuenow` en minutos) y botón secundario «Terminar». La cuenta no se anuncia cada segundo (`aria-live="off"`); el lector de pantalla oye el inicio, los 5 minutos finales y el final. Mientras el permiso de notificaciones esté sin decidir, enlace «Activar avisos del sistema». En descanso: «Descanso · 5 min» y botón «Saltar descanso» |
| **Confirmar «Terminar»** *(1.10)* | Modal | «¿Terminar el pomodoro?» + «Se guardarán 6 min 18 s en «Pagar arriendo» como interrumpido.» + «Seguir trabajando» (secundario, a la izquierda, con el foco al abrir) / «Sí, terminar» (primario). No es acción de peligro: no se borra nada |
| **Aviso al terminar** *(1.10)* | Pomodoro completado / Descanso terminado / Terminó mientras no estabas | Modal `role="alertdialog"` que **siempre** aparece, haya o no sonido y notificación (RF-49). «Pomodoro completado» + «25 min en «Pagar arriendo». Llevas 2 de 4 para el descanso largo. Te toca un descanso de 5 minutos.» + «Iniciar descanso (5 min)» / «Ahora no» (botones uno encima del otro en móvil, el principal arriba). Al completar el 4.º: «Llevas 4 de 4 para el descanso largo» y «Iniciar descanso largo (15 min)»; el siguiente vuelve a «1 de 4». El ciclo también vuelve a 1 al cambiar el día (RN-12). Descanso terminado: «Descanso terminado» + «Iniciar otro pomodoro» / «Ahora no». Al volver con un pomodoro vencido: toast de información «Tu pomodoro en «Pagar arriendo» terminó mientras no estabas. Se guardaron 25 min.» Al eliminar o completar la tarea del pomodoro en curso: toast de éxito ««Pagar arriendo» eliminada. Se guardaron los 12 min de su pomodoro.» o ««Pagar arriendo» completada. Se guardaron los 12 min de su pomodoro.» (RN-11) |
| **Tiempo invertido** *(1.10)* | Con sesiones / sin sesiones | En «Más detalles», debajo de las fechas: «Tiempo invertido» → «1 h 21 min» y debajo «en 4 pomodoros (3 completados)». Sin sesiones: «Aún sin pomodoros». En la tarea del pomodoro en curso, el botón cambia a «Ver pomodoro», que lleva a la barra. Botón primario «Iniciar pomodoro» en tareas pendientes |
| **Exportar tiempos** *(1.10)* | Modal con resumen / sin sesiones en el rango / descargando | Se abre con el botón secundario «Exportar tiempos» (icono `download`) junto al título «Mis tareas». Campos «Desde» y «Hasta» (por defecto, del 1 del mes a hoy; help text «Máximo un año»), formato con dos opciones de radio: «CSV para Excel» (por defecto) / «JSON». Resumen en vivo: «12 sesiones · 5 h 0 min». Botón primario «Descargar 12 sesiones». Sin sesiones: «No hay pomodoros en estas fechas» y el botón deshabilitado |

### 5.1 Foco y teclado
- Todo elemento interactivo muestra un **contorno de foco visible**: 2 px sólido color primario con separación de 2 px (`:focus-visible`).
- Orden de tabulación lógico: barra superior → "Nueva tarea" → buscador → filtros y orden → lista → paginación.
- Con un pomodoro en curso, la barra del pomodoro va **después** de la paginación y antes de "Nueva tarea" en el orden del HTML, igual que se ve en pantalla. Al abrir el aviso al terminar, el foco va a su botón principal; al cerrarlo vuelve a donde estaba.
- Es posible crear, completar y eliminar tareas usando solo el teclado.

---

## 6. Design tokens en código

Archivo `public/css/tokens.css`, cargado antes de `estilos.css`:

```css
:root {
  /* Marca — opción A, terracota (G-02 aprobada) */
  --color-primario: #B23A1E;
  --color-primario-hover: #8F2E17;
  --color-primario-suave: #FDF1EC;

  /* Neutros cálidos */
  --color-texto: #292524;
  --color-texto-secundario: #57534E;
  --color-texto-tenue: #78716C;
  --color-borde: #E7E1D9;
  --color-fondo: #FAF8F5;
  --color-superficie: #FFFFFF;
  --color-neutro-suave: #F5F5F4;

  /* Estados */
  --color-exito: #047857;       --color-exito-suave: #ECFDF5;
  --color-advertencia: #B45309; --color-advertencia-suave: #FFFBEB;
  --color-error: #BE123C;       --color-error-suave: #FFF1F2;
  --color-info: #1D4ED8;        --color-info-suave: #EFF6FF;

  /* Tipografía */
  --fuente: "Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --texto-xs: 0.75rem;   /* 12px */
  --texto-sm: 0.875rem;  /* 14px */
  --texto-base: 1rem;    /* 16px */
  --texto-lg: 1.25rem;   /* 20px */
  --texto-xl: 1.5rem;    /* 24px */
  --texto-2xl: 2rem;     /* 32px */

  /* Espaciado */
  --espacio-1: 0.25rem;
  --espacio-2: 0.5rem;
  --espacio-3: 0.75rem;
  --espacio-4: 1rem;
  --espacio-6: 1.5rem;
  --espacio-8: 2rem;
  --espacio-12: 3rem;

  /* Forma */
  --radio-sm: 6px;
  --radio-md: 12px;
  --radio-full: 9999px;
  --sombra-sm: 0 1px 2px rgb(0 0 0 / 0.06);
  --sombra-md: 0 4px 12px rgb(0 0 0 / 0.10);
  --sombra-lg: 0 12px 32px rgb(0 0 0 / 0.16);

  /* Layout */
  --ancho-max: 960px;

  /* Agregados en la 5B (versión 1.8) */
  --tactil: 44px;            /* área mínima de toque */
  --ancho-buscador: 420px;   /* buscador en tableta y escritorio */
  --borde-control: 1px solid var(--color-texto-tenue); /* campos y filtros (contraste ≥ 3:1) */
}
```

Regla: en `estilos.css` **no se escriben colores sueltos** y los espacios, radios, tamaños de letra, sombras y área táctil salen siempre de los tokens (`color: var(--color-texto)`). Así, cambiar la identidad visual es editar un solo archivo.

**Excepción aprobada por Eduar (15 dic 2026):** las medidas que solo usa **un** componente (ancho de una columna, tamaño de la casilla o del círculo de un aviso), los grosores de borde de 1–2 px y los puntos de quiebre de `@media` (CSS no admite variables ahí; son los de §4.5) se escriben directamente. Un token sirve cuando un valor se repite; si se usa en un solo lugar, no ahorra nada.

---

## 7. Pantallas a diseñar (mockups)

| # | Pantalla | Versiones | Requisitos (SRS) |
|---|---|---|---|
| P-01 | Inicio de sesión | Móvil y escritorio; con error de credenciales | RF-04, RF-05, RF-30 |
| P-02 | Registro | Móvil y escritorio; con errores de validación en tiempo real | RF-01 a RF-03, RF-30 |
| P-03 | Lista de tareas | Móvil y escritorio; con tareas pendientes, completadas y vencidas; buscador y orden; estado cargando (skeleton) | RF-11, RF-12, RF-18, RF-25, RF-26, RF-31 a RF-33, RF-36 |
| P-04 | Lista vacía | Sin tareas / sin resultados del filtro / sin resultados de la búsqueda | RF-31, RF-36 |
| P-05 | Crear y editar tarea | Modal con help text, contador y errores de validación | RF-10, RF-14, RF-20 a RF-24 |
| P-06 | Más detalles y confirmar eliminación | Modales | RF-13, RF-16, RF-32 |
| P-07 | Mensajes | Toasts de éxito y de error | RF-34 |
| P-08 | Páginas de error | 404, 401 (sesión expirada), 403 (token CSRF no válido: "Tu sesión no es válida. Recarga la página."), 500, 503 (mantenimiento) y sin conexión | RNF-20 |
| P-09 | Iniciar pomodoro y pomodoro en curso *(1.10)* | Móvil: menú ⋮ con «Iniciar pomodoro»; lista con la barra del pomodoro (con filtros y orden); final de la lista a 360 × 640. Escritorio: tabla con la tarjeta del pomodoro y el menú ⋮ de otra tarea con «Iniciar pomodoro» deshabilitado | RF-40, RF-41, RF-48, RNF-22 |
| P-10 | Terminar, completado y descanso *(1.10)* | Móvil: confirmar «Terminar», aviso «Pomodoro completado», barra de descanso y aviso de «terminó mientras no estabas» | RF-43, RF-44, RF-49, RN-10 |
| P-11 | Tiempo invertido y exportar tiempos *(1.10)* | Móvil: «Más detalles» con tiempo invertido; modal «Exportar tiempos» | RF-13, RF-46, RF-47 |

El formulario de tarea tiene 5 campos (título, descripción, prioridad, fecha de inicio y fecha fin estimada), así que no requiere pasos (el estándar los exige a partir de ~6 campos o varios grupos). El registro tampoco.

**Campos de fecha del formulario (P-05, ADR-013):**

| Campo | Etiqueta visible | Valor inicial | Help text | Error |
|---|---|---|---|---|
| `fecha_inicio` | "Fecha de inicio" | Hoy | "Cuándo empiezas la tarea." | "La fecha de inicio es obligatoria." |
| `fecha_fin_estimada` | "Fecha fin aproximada (opcional)" | Vacío | "Cuándo crees que la terminarás. El cierre real es cuando la marcas como completada." | "No puede ser anterior a la fecha de inicio." |

El campo de fin usa `min` igual a la fecha de inicio, para que el calendario no deje elegir una anterior.

### 7.1 Proceso
1. **Wireframes** (baja fidelidad) de P-01 a P-08 → se aprueba la estructura. ✓ **Aprobados el 9 dic 2026** (versión móvil, en el lienzo de diseño de Claude "Wireframes task-manager-web"). ✓ Escritorio de P-01 a P-03 **aprobado el 15 dic 2026**.
2. **Mockups** (alta fidelidad) aplicando esta guía → se aprueba el aspecto. ✓ **Aprobados el 9 dic 2026** (versión móvil de P-01 a P-08, en el mismo lienzo, sección "Mockups móvil · terracota"). ✓ **Escritorio aprobado (15 dic 2026):** sección "Mockups escritorio · P-01 a P-03" del lienzo: P-01 y P-02 con panel de marca a la izquierda; P-03 como tabla. ✓ **Ajuste ADR-013 aprobado (15 dic 2026):** P-03 ("9 dic → 12 dic", "Desde 10 dic", "Cerrada el 8 dic"), P-05 (fecha de inicio con hoy + fecha fin aproximada opcional, cada una con su help text) y P-06 (inicio, fin aproximado y cierre real en "Más detalles"). ✓ **Buscador y orden (PA-14), aprobados el 15 dic 2026:** P-03 escritorio con buscador y encabezados ordenables; P-03 móvil con buscador y "Ordenar por"; P-04 escritorio "Sin resultados de la búsqueda".
3. **Prototipo** navegable (opcional) → se valida el flujo.
4. Construcción en HTML + CSS + Alpine.js (Etapa 5B).

**Pomodoro (P-09 a P-11), 2026-12-21:** mockups en el mismo lienzo, sección «Mockups pomodoro · P-09 a P-11». ✓ **Móvil aprobado por Eduar el 2026-12-21**, con 8 correcciones aplicadas el mismo día:
- filtros y orden visibles con el pomodoro en curso;
- «Llevas 2 de 4 para el descanso largo», con el ciclo que vuelve a 1;
- aviso al completar una tarea con pomodoro;
- vista de 360 × 640 sin tapar la última tarea;
- recuadro de notas de P-10 corregido.

✓ **Escritorio aprobado por Eduar el 2026-12-21:** P-09 con la tarjeta del pomodoro fija abajo a la derecha y el menú ⋮ en el mismo orden que en el celular (Más detalles, Iniciar pomodoro, Editar, Eliminar).

### 7.2 Herramientas posibles
| Herramienta | Tipo | Nota |
|---|---|---|
| **Figma** | Web, plan gratuito | El estándar de la industria |
| **Penpot** | Web, código abierto y gratuito | Alternativa libre a Figma |
| **Claude** | Mockups generados aquí mismo | Rápido para iterar sobre esta guía |
| HTML + CSS directo | Código | El "mockup" ya es la interfaz real |

---

## 8. Checklist de accesibilidad (WCAG 2.2 nivel AA)

- [x] Texto normal con contraste ≥ 4.5:1; texto grande y bordes de controles ≥ 3:1.
- [x] Ninguna información depende solo del color (prioridad, estado, errores, filtro activo).
- [x] Todos los inputs tienen `<label>` asociado y help text con `aria-describedby`.
- [x] Los errores de formulario se anuncian con `aria-live="polite"`.
- [x] Foco visible en todos los elementos interactivos.
- [x] Toda la app funciona solo con teclado.
- [x] Botones de solo icono con `aria-label`.
- [x] Áreas táctiles de al menos 44×44 px en móvil.
- [x] `lang="es"` en `<html>`; estructura con `<header>`, `<main>`, `<footer>`.
- [x] Sin scroll horizontal desde 320 px (reflow).
- [x] Respeta `prefers-reduced-motion`.

**Verificado el 19 dic 2026 (iteración 5B)** en la interfaz real, a 393 y 1280 px, en la lista, el menú ⋮, el formulario con errores, el detalle, la confirmación de eliminar, los avisos, "sin resultados" y las páginas 404, 500 y sin conexión:

- Contraste medido en cada texto visible (y en los *placeholder*): ninguno por debajo de 4.5:1 (3:1 en texto grande).
- Botones y enlaces con nombre accesible, campos con etiqueta y `aria-describedby` válidos: sin faltantes.
- Áreas táctiles: se corrigieron a 44 px el logo "Tareas", los filtros y los encabezados ordenables (medían 30–40 px).
- Teclado (24 comprobaciones): Tab en el orden visual con foco visible; crear una tarea con Tab + Enter; Esc cierra el menú y los modales; abrir, editar y eliminar desde el menú ⋮. Se corrigió que el foco se perdía en `<body>` al cerrar un modal abierto desde el menú: ahora vuelve al botón ⋮ (o a "Nueva tarea" si la tarea se eliminó).
- Texto ampliado hasta 200 % a 320 px sin scroll horizontal.
- **Lighthouse (Chrome):** accesibilidad **100** en móvil y escritorio; buenas prácticas y SEO **100**; rendimiento **100** en escritorio y **87–90** en móvil (mediana de 7 mediciones; varía con la CPU del equipo, porque Lighthouse la simula 4 veces más lenta). El resto del tiempo en móvil es el arranque de la librería Alpine CSP.

---

## 9. Fuera de esta versión

- Modo oscuro (los tokens ya lo facilitan para la versión 2).
- Ilustraciones personalizadas.
- Animaciones complejas.

## 10. Decisiones pendientes de aprobar

| # | Decisión | Propuesta |
|---|---|---|
| G-01 | Nombre visible del producto | **Aprobado (15 dic 2026):** "Tareas" |
| G-02 | Color primario | **Aprobado (9 dic 2026):** base de neutros cálidos + acento terracota `#B23A1E` (opción A) |
| G-03 | Fuente | **Aprobado (15 dic 2026):** Inter, alojada localmente en `public/fonts/` (funciona sin internet) |
| G-04 | Mostrar "por Shonna Tech" | **Aprobado (9 dic 2026):** debajo del logo en login/registro y en el pie de página. Objetivo: que el repositorio público y la app muestren los proyectos de Eduar y de Shonna Tech |
| G-05 | Crear y editar en modal o en panel lateral | Modal (hoja inferior en móvil) — aprobado con los wireframes (9 dic 2026) |
| G-06 | Herramienta de mockups | Lienzo de diseño de Claude — usado para los wireframes aprobados (9 dic 2026) |
| G-07 | Cómo distinguir el botón Eliminar del primario terracota | **Aprobado (9 dic 2026):** error en carmesí `#BE123C` + icono de papelera en el botón Eliminar |
| G-08 | Logo | **Aprobado (9 dic 2026):** "T" con check, sección 1.3 |

---

## 11. Estándar Shonna Tech y excepciones aprobadas

Este proyecto aplica completo el estándar **`estandares-ui-ux-shonna`**:
- Mobile-first.
- Buscador, orden por columna y estado en la URL (PA-14, resuelta el 15 dic 2026: se aplica el estándar §2.1).
- Tablas de 4 a 5 columnas con "Opciones" ⋮ y "Más detalles", y la fila entera clicable. *Lista de tareas: tarjetas en móvil y tableta, tabla desde 1024 px (PA-03, resuelta el 15 dic 2026).*
- Help text y validación en tiempo real con `pattern`, MIN y MAX.
- Formularios por pasos cuando son largos, sin perder datos.
- Estados de cargando, vacío y error.
- Confirmación antes de eliminar.
- Páginas de error.
- Cero CDN.
- Accesibilidad.

**Jerarquía:** requisitos del cliente/SRS > esta guía > estándar. Cuando un pedido contradiga el estándar, se avisa del choque, se propone una alternativa y, si se aprueba la excepción, se registra aquí.

### 11.1 Excepciones aprobadas al estándar

| # | Qué se cambió | Quién lo pidió | Fecha | Motivo |
|---|---|---|---|---|
| — | Ninguna por ahora | — | — | — |

---

## 12. Preguntas abiertas

| ID | Pregunta | Opciones | Afecta |
|---|---|---|---|
| PA-03 | ~~Tarjetas o tabla~~ **Resuelta (15 dic 2026, Eduar):** opción B, tarjetas en móvil y tableta y tabla desde 1024 px, como pide el estándar | — | §4.5, §5 |
| ~~PA-09~~ | ~~Página 403 en P-08~~ | **Resuelta (2026-12-09):** se mantiene; la API responde 403 cuando el token CSRF no es válido (ADR-014) | P-08 |
| PA-10 | ~~Mismo ámbar para "Media" y "Vencida"~~ **Resuelta (15 dic 2026, Eduar):** se distinguen por forma. "Media" es etiqueta con fondo; "Vencida" es texto en negrita con icono de reloj, sin fondo | — | §2.3, §2.4 |
| PA-14 | ~~Buscador y orden por columna~~ **Resuelta (15 dic 2026, Eduar):** opción B, se cumple el estándar §2.1. SRS 1.5 (RF-25, RF-26, RF-36), SDD 1.7 y `api.md` 1.3 | — | §5, RF-11, RF-18 |
| G-01 | ~~Nombre visible~~ **Resuelta (15 dic 2026):** "Tareas" | — | §1.1 |
| G-03 | ~~Fuente~~ **Resuelta (15 dic 2026):** Inter alojada localmente | — | §3.1 |
