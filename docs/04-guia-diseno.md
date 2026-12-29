# Guía de Diseño UI (Guía de estilo + Design Tokens) — task-manager-web

| Versión | Fecha | Estado | Autor |
|---|---|---|---|
| 1.21 | 2026-12-29 | Aprobada (P-01 a P-13 y logo «anillo de enfoque» aprobados) | Eduar Corrales — Shonna Tech |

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
| 1.11 | 2026-12-24 | **Paso 3 del pomodoro, pedido de Eduar:** componente nuevo **Botón «Iniciar» en la lista** (visible sin abrir el menú, 44 px; en la tarea en curso se cambia por el tiempo restante y en las demás queda deshabilitado con el motivo); la columna Opciones de la tabla pasa de 84 a 168 px para el botón y el ⋮, y Fechas, de 210 a 170 px (siguen 5 columnas); la tarjeta móvil lleva el botón debajo de las etiquetas. **Campo de contraseña** con botón de ojo para mostrar u ocultar (P-01 y P-02). Orden de tabulación de la fila (§5.1). Mockups de la lista con «Iniciar» en escritorio y móvil, por aprobar (§7.1) | RF-37, RF-48 |
| 1.12 | 2026-12-24 | **Decisiones de Eduar sobre los mockups de la 1.11 (le gustaron, con cambios):** el botón pasa de «Iniciar» a **«Tomar tiempo»** en la lista, el menú ⋮ y «Más detalles», y la columna Opciones pasa a 208 px (siguen 5 columnas); componente nuevo **Modal «Tomar tiempo»** con las cuatro duraciones, help text, validación en tiempo real, foco inicial en «Iniciar pomodoro», «Guardar los cambios en» (Solo esta tarea / Todas mis tareas) y «Restablecer valores» (pantalla nueva P-12); el ojo de la contraseña **sin `aria-pressed`** y con mockup en P-01 y P-02; los textos del aviso usan los minutos y el ciclo de la sesión; sin inicio automático. **Aprobados por Eduar el mismo día con dos ajustes:** el modal en móvil se desplaza con los botones siempre visibles (también a 360 × 640 y con el teclado abierto, mockups nuevos), y «Restablecer valores» vuelve a los generales si la tarea tiene valores propios o a los de fábrica si no, con un texto que dice a cuáles | RF-37, RF-48 a RF-51, RN-13 |
| 1.13 | 2026-12-26 | Eduar aprueba los dos mockups del modal móvil a 360 × 640 (sin teclado y con el teclado abierto). **Cierre de modales con un clic por fuera** (RF-38), con una sola regla para todos (componente «Modal»): «Más detalles» y los avisos se cierran; una confirmación se cierra como «Cancelar», sin ejecutar la acción; un formulario se cierra solo si no tiene cambios. El clic empieza y termina fuera; el foco vuelve al botón que abrió el modal; ✕ y Esc no cambian. En la parte A, el aviso «Pomodoro completado» lleva un solo botón, «Entendido»; «Iniciar descanso» y «Ahora no» llegan con los descansos (parte B). Aviso flotante de **información** (azul, icono `info`) para «terminó mientras no estabas» | RF-38, RF-43, RF-49 |
| 1.14 | 2026-12-26 | **Parte B del pomodoro:** barra en **descanso** («Descanso · 5 min», «Después: «Pagar arriendo»», «Saltar descanso», colores de §2.6); en la barra, «Sonido bloqueado» + «Activar sonido» cuando el navegador no deja sonar, «Activar avisos» mientras el permiso esté sin decidir y el botón de altavoz «Sonido y avisos»; el aviso «Descanso terminado» con «Iniciar otro pomodoro» / «Ahora no»; los botones del aviso, uno encima del otro en móvil y en fila desde tableta; nuevo modal **«Sonido y avisos»** (volumen, «Silenciar las alarmas», «Probar sonido», avisos del sistema), que también se abre desde el altavoz de la cabecera; el título de la pestaña con la cuenta regresiva | RF-48, RF-49, RF-52 |
| 1.15 | 2026-12-26 | **Exportar tiempos (paso 4), según el mockup P-11:** el botón «Exportar tiempos» va junto a «Mis tareas» en el celular y en escritorio (allí, a la izquierda de «Nueva tarea»); el foco empieza en «Desde»; los errores de las fechas salen al instante debajo de la ayuda, con icono y el nombre del campo; mientras se cuenta, «Contando tus sesiones…»; sin sesiones o con errores, «Descargar» queda deshabilitado; la sesión vencida se avisa dentro del modal con «Iniciar sesión»; al descargar se cierra y sale el toast «Descargaste 12 sesiones en tiempos-….csv.». A 360 px, «Cancelar» toma su ancho y «Descargar 12 sesiones» el resto, en una línea | RF-46, RF-47 |
| 1.16 | 2026-12-28 | **Lugar de los toasts** (incluido el saludo), elegido por Eduar: flotantes **arriba, justo debajo de la cabecera**, a la derecha en escritorio y arriba en el celular, en lugar de abajo. Antes salían encima del pie fijo y tapaban botones de la lista cerca de la barra del pomodoro. Regla: **que tapen lo menos posible**: angostos (320 px desde tableta), con ✕, y **solo el aviso recibe clics**: alrededor, el clic pasa a la página. **Nunca tapan la barra ni la tarjeta del pomodoro**. Mientras duran (4 s) pueden tapar un botón de la página; Eduar lo aceptó frente a un espacio que empuje el contenido | RF-34 |
| 1.17 | 2026-12-28 | **Toasts centrados desde tableta** (pedido de Eduar): en laptop y PC (desde 1024 px), centrados arriba, debajo de la cabecera, de 272 px: no tapan «Nueva tarea» y quedan a unos 4 px de «Exportar tiempos» sin taparlo (a 320 px tapaban 20 px de él). En tableta (640 a 1023 px) también centrados, porque es lo que menos tapa: a la derecha tapaban «Exportar tiempos» entero; centrados no lo tocan desde 700 px y, entre 640 y 699 px, rozan como máximo 16 px de su margen izquierdo. En el celular no cambian. Siguen: 4 s, ✕, máximo 3 y el clic pasa a la página fuera del aviso | RF-34 |
| 1.18 | 2026-12-28 | **Registro cerrado (RF-53, ADR-023):** con `REGISTRO_ABIERTO=false`, P-01 no muestra «¿No tienes cuenta? Regístrate» y P-02 muestra el título «Registro cerrado» y el texto «El registro de cuentas está cerrado en esta versión.», sin formulario, con «¿Ya tienes cuenta? Inicia sesión». Mientras se consulta, el enlace y el formulario esperan ocultos. Sin componentes nuevos. Pendiente: el panel lateral de P-02 en escritorio sigue diciendo «Crea tu cuenta y empieza hoy» | RF-53 |
| 1.19 | 2026-12-29 | **Interfaz de la demo (iteración 9, paso 5, RF-59):** botón secundario «Probar la demo» en P-01 (debajo del formulario, tras una línea con «o») y en P-02 con el registro cerrado, con su ayuda «Sin correo ni contraseña. Una cuenta solo para ti, que se borra en 2 horas.» (la duración sale de la configuración) y los errores 409, 429 y 503 ahí mismo; con el registro cerrado y la demo encendida, el panel de P-02 dice «Prueba Tareas sin crear una cuenta.» (con la demo apagada el panel sigue como en 1.18). Componentes nuevos: **Banda de la demo**, **«Salir de la demo»** con su confirmación y el aviso **«La demo terminó»**. Pantalla nueva P-13. Con la demo apagada nada cambia (comprobado píxel a píxel a 360, 768 y 1280 px) | RF-53, RF-55, RF-59 |
| 1.20 | 2026-12-29 | **La app pasa a llamarse «Enfoque»** (decisión de Eduar, G-01) y estrena el **logo «anillo de enfoque»** (G-08): un anillo abierto con un punto en el centro, en blanco sobre el mismo cuadrado terracota, que reemplaza la «T» con visto (§1.3). «Mis tareas», «Nueva tarea» y todo lo que habla de tareas siguen igual (§1.1). El favicon (`favicon.svg`, nuevo) dibuja el anillo más grande dentro del fondo para leerse a 16 px. Regla nueva: **el logo nunca se anima ni se usa como indicador de carga**. Título de la pestaña: «Mis tareas · Enfoque», «18:42 · Enfoque». En el celular «Cerrar sesión» va sin icono, como «Salir de la demo», para caber a 360 px. Se publicará en `enfoque.shonnatech.com` | RF-48, RNF-15 |
| 1.21 | 2026-12-29 | **Logo y demo aprobados en pantalla por Eduar.** **Panel de P-01 en escritorio** (pedido de Eduar): «Tus tareas y tu tiempo, en un solo lugar.» y debajo «Organiza lo que tienes que hacer y mide cuánto te toma, con pomodoros.» (antes «Lo que tienes que hacer, en un solo lugar.» / «Anota tus tareas, ponles fecha y márcalas cuando las termines.»). Comprobado a 1024 × 768, 1024 × 600, 1280 × 800 y 1280 × 720: dos líneas cada uno, dentro del panel y sin scroll | RF-30 |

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
- **Nombre visible en la interfaz:** **"Enfoque"** *(1.20; antes "Tareas")*. Dice para qué sirve la app (concentrarse en una tarea a la vez, con el pomodoro) y no se confunde con lo que guarda: las **tareas** se siguen llamando así («Mis tareas», «Nueva tarea»).
- **Dónde va el nombre:** cabecera, título de la pestaña («Mis tareas · Enfoque»), pie («Enfoque · por Shonna Tech»), login, registro, páginas de error, avisos, metadatos y textos para lector de pantalla («Enfoque, ir al inicio»).
- **Dónde no cambia:** el repositorio (`task-manager-web`), las bases de datos, las rutas de la API, las variables de entorno, las cookies y las claves de `localStorage` y `sessionStorage` (también la caché del Service Worker, `tareas-sin-conexion-v…`).
- **Dirección pública:** `enfoque.shonnatech.com` (SDD §12.2).
- Se muestra **"por Shonna Tech"** debajo del logo (login y registro) y en el pie de página (G-04, aprobado el 9 dic 2026).

### 1.2 Personalidad
Clara, ordenada, tranquila y **cálida**. La interfaz debe transmitir **control** y **foco**, no urgencia ni ruido. La base de color es de neutros cálidos (ver 2.0), no de grises azulados.

| Es | No es |
|---|---|
| Limpia y con espacio | Recargada |
| Directa | Técnica o fría |
| Amable | Infantil |

### 1.3 Logo «anillo de enfoque» *(1.20; reemplaza la «T» con visto aprobada el 9 dic 2026)*
- **Isotipo:** un **anillo abierto** (le falta el cuarto de arriba a la izquierda) con un **punto lleno en el centro**, en blanco, dentro del mismo cuadrado de esquinas redondeadas (radio 25 %) del color de acento `--color-primario` (`#B23A1E`). Se lee como un objetivo: concentrarse en una cosa.
- **Trazo base (SVG, viewBox 24×24, línea de 2.6, extremos y uniones redondeados):** anillo `M12 4a8 8 0 1 1-8 8` y punto `<circle cx="12" cy="12" r="3.1">` relleno, sin borde. En el panel de login y registro va en `currentColor` (terracota sobre blanco).
- **Logotipo:** la palabra "Enfoque" en Inter, peso 700, color texto principal, a la derecha del isotipo.
- **Archivos:**

| Archivo | Uso | Anillo dentro del cuadrado de 32 |
|---|---|---|
| `public/img/logo.svg` | Cabecera, login y registro en móvil, páginas de error, avisos del sistema | Escala 0,875: ocupa unos 16 px, con aire alrededor |
| `public/img/favicon.svg` | Favicon de todas las páginas | Escala 1,47: ocupa unos 27 px (margen de 2,4 px), para que a 16 px se vean el anillo y el punto y no una mancha |
| SVG en línea en `login.html` y `registro.html` | Panel de marca en escritorio | El trazo base, a 32 px |

- **Versiones:**
  - Completa (isotipo + texto) → barra superior y pantallas de login/registro.
  - Solo isotipo → favicon (32×32 y 16×16) y aviso del sistema.
- **Área de respeto:** alrededor del logo, un espacio libre mínimo igual a la mitad del alto del isotipo. El favicon no la lleva: a 16 px necesita todo su cuadrado.
- **Tamaño mínimo:** isotipo de 24 px; por debajo se usa el favicon, que es su versión para 16 px.
- **Formato:** SVG (se escala sin perder calidad y pesa poco).
- **Nunca se anima ni se usa como indicador de carga** *(1.20)*: no gira, no late, no cambia de color ni de tamaño. Para «cargando» están el **Spinner** y el **Skeleton** (§5). Así el logo nunca parece algo que está pasando. Lo comprueba `tests/frontend-marca.test.js`.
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
| **Campo de contraseña** *(1.11)* | Oculta / visible | Campo de texto con un botón de ojo **dentro del borde, a la derecha** (P-01 y P-02, RF-37). Botón fantasma de 44 × 44 px, icono de 20 px en `--color-texto-secundario`: `eye` mientras está oculta y `eye-off` mientras se ve. `type="button"` (no envía el formulario), `aria-label` que cambia de «Mostrar contraseña» a «Ocultar contraseña» y `aria-controls` con el id del campo. **Sin `aria-pressed`** *(1.12)*: el nombre ya dice lo que hará el botón, y si además fuera un botón de alternar, el lector leería «Ocultar contraseña, presionado», que confunde. Al pulsarlo solo cambia el `type` del campo entre `password` y `text`: **no se borra lo escrito**, el cursor se queda donde estaba y el foco sigue en el botón. Se usa con Tab y luego Enter o Espacio, con su contorno de foco. El campo deja 44 px de relleno a la derecha para que el texto no pase por debajo del ojo. Al enviar el formulario se vuelve a ocultar. En el registro, el help text de la contraseña sigue debajo y el ojo no lo tapa |
| **Select de prioridad** | — | Opciones con texto "Alta / Media / Baja"; por defecto "Media" |
| **Casilla de completar** | Vacía / marcada | Área clicable de 44×44 px |
| **Tarjeta de tarea** | Pendiente / Completada / Vencida | Título, descripción (máx. 2 líneas), etiqueta de prioridad, fechas ("9 dic → 12 dic": inicio → fin estimada; si no hay fin: "Desde 9 dic") y menú ⋮ (Más detalles, Iniciar pomodoro, Editar, Eliminar; ver «Menú ⋮ de la tarea»). Debajo de las etiquetas, el **botón «Tomar tiempo»** en las tareas pendientes *(1.11; nombre en 1.12)*. Toda la tarjeta abre "Más detalles", que también muestra la fecha de cierre real |
| **Tabla de tareas** (≥ 1024 px) | Pendiente / Completada / Vencida / Fila con menú abierto | 5 columnas: casilla de completar · Tarea (título + descripción en una línea con «…») · Prioridad (120 px) · Fechas (170 px) · Opciones (208 px: botón «Tomar tiempo» y ⋮, alineados a la derecha; en una completada, solo el ⋮ en el mismo sitio) *(anchos en 1.11 y 1.12)*. Tarea se queda con el resto: 402 px a 1280. Toda la fila abre "Más detalles" (`cursor: pointer`; el clic en la casilla y en ⋮ no abre la fila). Debajo: "Mostrando 1–20 de 45", selector "Por página" 10 / 20 / 50 y "Anterior" / "Siguiente" (paginación del servidor, RF-19). Cargando: filas skeleton con la forma de la tabla. **Orden (RF-26):** los encabezados Tarea, Prioridad y Fechas son botones; el clic ordena por esa columna y el segundo clic invierte la dirección y el tercero vuelve al orden por defecto. La columna activa muestra una flecha ↑ o ↓ y `aria-sort`; las demás, un icono ↕ tenue. Sin columna activa se usa el orden de RF-18 (lo urgente primero) |
| **Buscador** | Vacío / con texto / buscando | Encima de la lista, con lupa y la etiqueta "Buscar tareas". Placeholder: "Buscar por título o descripción". Busca unos 300 ms después de dejar de escribir y vuelve a la página 1; botón ✕ ("Limpiar búsqueda", 44 px) cuando hay texto. Máximo 100 caracteres (RF-25) |
| **Ordenar por** (móvil y tableta) | — | Select junto a los filtros, porque las tarjetas no tienen encabezados: "Más urgentes" (por defecto, RF-18), "Título (A–Z)", "Prioridad (alta primero)", "Fecha fin (más cercana)" |
| **Etiqueta (pill)** | Prioridad, estado | Icono + texto, nunca solo color |
| **Spinner** | En botón / en línea | Para acciones cortas; siempre con texto |
| **Skeleton** | Tarjeta de tarea | Mientras carga la lista; bloques grises con la forma de la tarjeta y texto oculto "Cargando tareas…" para lectores de pantalla |
| **Alerta / Toast** | Éxito, error, info, advertencia | Icono + texto; los toasts desaparecen a los 4 s y se pueden cerrar con un botón "×" que tiene `aria-label`. Info *(1.13)*: `--color-info` sobre `--color-info-suave` con icono `info`. **Lugar *(1.16, 1.17)*:** flotantes, justo debajo de la cabecera. En el celular, a lo ancho (16 px a cada lado). **Desde tableta (640 px), centrados y de 272 px:** en laptop y PC no tapan «Nueva tarea» y quedan a unos 4 px de «Exportar tiempos» sin taparlo; en tableta («Nueva tarea» va en el pie) no tocan «Exportar tiempos» desde 700 px, y entre 640 y 699 px rozan como máximo 16 px de su margen izquierdo. Si cambian el ancho máximo de la página (960 px) o esos botones, hay que volver a medir. **Tapan lo menos posible:** angostos, con ✕ de 44 × 44 y **solo el aviso recibe clics**: el espacio alrededor y entre avisos deja pasar el clic a la página (`pointer-events: none` en el contenedor). **Nunca tapan la barra ni la tarjeta del pomodoro**: el alto disponible termina antes del pie fijo. Máximo 3 a la vez; el más nuevo va arriba y, si no caben, se oculta el más viejo. El alto de la cabecera se mide con `ResizeObserver` (`--alto-cabecera`) |
| **Modal** | Más detalles / Confirmar eliminación / Formulario | Botón Peligro "Eliminar" a la derecha y "Cancelar" a la izquierda; se cierra con Esc y devuelve el foco. **Clic por fuera** *(1.13, RF-38)*, igual en todos los modales: **«Más detalles» y avisos** (como «Pomodoro completado») → se cierran. **Confirmaciones** (eliminar, terminar el pomodoro) → se cierran y equivale a «Cancelar»: nunca ejecuta la acción. **Formularios** (nueva tarea, editar, «Tomar tiempo») → sin cambios se cierran; con cambios no pasa nada, para no perder lo escrito (se sale con «Cancelar», ✕ o Esc). El clic debe **empezar y terminar fuera** del rectángulo del modal: seleccionar texto adentro y soltar afuera no cierra, ni el botón derecho. Al cerrar, el foco vuelve al botón que abrió el modal (o al ⋮ si se abrió desde el menú). ✕ y Esc siguen igual. Con un modal abierto, la página de fondo no se desplaza |
| **Estado vacío** | Sin tareas / Sin resultados del filtro / Sin resultados de la búsqueda | Icono + mensaje + botón de acción. Búsqueda: "No hay resultados para «texto»" + botón "Limpiar búsqueda" |
| **Barra superior** | Cuenta real / Demo *(1.19)* | Logo a la izquierda; nombre del usuario y botón "Cerrar sesión" a la derecha. En una cuenta demo el botón dice **«Salir de la demo»** («Saliendo…» mientras sale), con `aria-haspopup="dialog"`. *(1.20)* En el celular (menos de 640 px) **«Cerrar sesión» y «Salir de la demo» van sin icono**: con «Enfoque» la marca es 15 px más ancha y, con icono, «Cerrar sesión» se partía en dos líneas a 360 px. El logo nunca se parte |
| **Botón «Probar la demo»** *(1.19)* | Normal / «Creando tu demo…» (deshabilitado, con spinner) / con error | Solo con la demo encendida (`demo_activa` de GET /configuracion); con la demo apagada no existe en pantalla. Secundario y a lo ancho, porque la acción principal del login sigue siendo «Iniciar sesión». En P-01 va debajo de la tarjeta del formulario, tras una línea con «o»; en P-02 solo con el registro cerrado, en lugar del formulario. Debajo, su ayuda (vinculada con `aria-describedby`): «Sin correo ni contraseña. Una cuenta solo para ti, que se borra en 2 horas.», con la duración de la configuración. Los errores 409, 429 y 503 salen encima del botón, con icono y `role="alert"`, y el botón vuelve a estar disponible |
| **Banda de la demo** *(1.19)* | Normal (info) / Faltan 5 minutos (advertencia) | Solo en una cuenta demo. Fija arriba (`position: sticky`), encima de la cabecera, a todo lo ancho; al desplazar la página se queda. Normal: `--color-info` sobre `--color-info-suave`, icono `info` y «Estás en la demo. No escribas datos reales. Todo se borra a las 3:45 p. m.»; en el celular (< 640 px) el texto corto «Demo: sin datos reales. Se borra a las 3:45 p. m.». Faltando 5 minutos: `--color-advertencia` sobre `--color-advertencia-suave`, icono `clock`, texto en negrita «Quedan 5 minutos de demo. …» (corto: «Quedan 5 min de demo. …») y el lector de pantalla lo oye **una vez** (`role="status"`). La hora va en formato de 12 horas con espacios que no se parten («p. m.» nunca queda sola) y con «a la» para la una («a la 1:34 p. m.»). Cuenta con el reloj del servidor. No tapa nada: el pie fijo del pomodoro sigue abajo y los avisos (toasts) bajan lo que mide la banda (`--alto-banda`); el foco con Tab tampoco queda debajo (`scroll-padding-top`) |
| **Confirmar «Salir de la demo»** *(1.19)* | Modal | «¿Salir de la demo?» + «Si sales, no podrás volver a esta demo.» + «Seguir en la demo» (secundario, a la izquierda, con el foco al abrir) / «Sí, salir» (primario). Es una confirmación: Esc y el clic por fuera equivalen a «Seguir en la demo», y el foco vuelve al botón |
| **Aviso «La demo terminó»** *(1.19)* | Normal / «Creando tu demo…» / con error (429, 503) | Modal `role="alertdialog"` que aparece al llegar la hora o cuando el servidor responde 401 en la demo. «La demo terminó» + «Se acabó el tiempo de esta demo y sus datos se borrarán. Puedes empezar otra, con datos de ejemplo nuevos.» + «Volver al inicio» (secundario, a la izquierda) / «Probar otra demo» (primario, con el foco al abrir). **No se cierra** con Esc, con clic por fuera ni con ✕ (no tiene): la demo ya no sirve y hay que elegir una salida. «Probar otra demo» entra a una demo nueva; «Volver al inicio» va al inicio de sesión |
| **Filtros** | Todas / Pendientes / Completadas | Botones segmentados; el activo se marca con fondo, **texto en negrita** y `aria-pressed="true"` |
| **Botón «Tomar tiempo» en la lista** *(1.11; nombre en 1.12)* | Disponible / En curso (tiempo restante) / Deshabilitado con motivo / No aparece | Atajo visible (RF-48): no hace falta abrir el ⋮, pero «Tomar tiempo» sigue en el ⋮ y en «Más detalles», y los tres abren el **Modal «Tomar tiempo»**. Botón secundario de **44 px de alto** (también en escritorio), icono `timer` en `--color-primario` + texto «Tomar tiempo»; `aria-label` «Tomar tiempo en «Pagar arriendo»», porque el texto solo se repite en cada fila; `aria-haspopup="dialog"`. El clic en él no abre la fila ni la tarjeta. **Disponible:** en cada tarea pendiente cuando no hay pomodoro en curso; al pulsarlo abre el modal. **En curso:** en la tarea del pomodoro se cambia por el tiempo restante «18:42» (icono `timer`, borde y texto `--color-primario` sobre `--color-primario-suave`, números tabulares), que lleva el foco a la barra del pomodoro; `aria-label` «Pomodoro en curso en «Pagar arriendo»: quedan 18 minutos 42 segundos. Ir a la barra del pomodoro». Se actualiza cada segundo pero no se anuncia (igual que la barra). **Deshabilitado:** en las demás pendientes, con `aria-disabled="true"` en lugar de `disabled`, para que siga en el orden de Tab y el lector de pantalla lea el motivo (`aria-describedby`): «Ya tienes un pomodoro en curso en «Pagar arriendo».». Se ve al 50 % de opacidad con cursor no permitido; el texto del motivo va a opacidad completa. En móvil el motivo se ve siempre al lado del botón, corto: «Ya tienes uno en curso». En escritorio, por falta de espacio en la columna, aparece como globo debajo del botón al pasar el ratón, al recibir el foco o al pulsarlo, y se cierra con Esc o al salir. **No aparece:** en las tareas completadas (deja libre el espacio, el ⋮ no se mueve). Si el inicio falla con 409 (otra pestaña ya empezó uno), la lista se actualiza con el pomodoro que ya corre y se muestra el mensaje de la API |
| **Modal «Tomar tiempo»** *(1.12)* | Al abrir / con cambios / con error | Hoja inferior en móvil y modal de 600 px en escritorio (G-05), `role="dialog"` y `aria-modal`. Título «Tomar tiempo» y debajo «En «Pagar arriendo»». Una línea con icono `info` dice de dónde vienen los valores: «Valores de esta tarea», «Tus valores generales» o «Valores de fábrica» (más «Cambiaste algunos.» si hubo cambios). **Cuatro campos numéricos** en dos columnas (`type="number"`, `inputmode="numeric"`, `step="1"`, `min`/`max`, 48 px de alto, unidad a la derecha dentro del campo): «Trabajo» (min, help «De 1 a 120 minutos.»), «Descanso» (min, «De 1 a 60 minutos.»), «Descanso largo» (min, «De 1 a 60 minutos.») y «Descanso largo cada» (pomodoros, «De 2 a 10 pomodoros.»). **Validación en tiempo real:** al escribir, un valor vacío, decimal o fuera de rango cambia el help text por el error con icono («Escribe un número entero de 1 a 120.»), `aria-invalid` y borde de error; los errores del servidor (400) se muestran igual en su campo. **«Guardar los cambios en»** (`fieldset` con dos radios de 44 px y su ayuda) aparece solo cuando algún valor es distinto del que se cargó: «Solo esta tarea» (marcada, «Las demás siguen igual.») / «Todas mis tareas» («Menos las que tienen valores propios.»). **«Restablecer valores»** (botón fantasma con icono `rotate-ccw`; debajo, un texto en `--color-texto-secundario` unido con `aria-describedby` que dice a cuáles vuelve): si la tarea **tiene valores propios**, pone los generales del usuario (o los de fábrica, si no tiene generales) con «Vuelve a tus valores generales: 30, 5, 15 y 4.»; al iniciar, la tarea deja de tener valores propios. Mientras no se cambie otro campo, «Guardar los cambios en» no aparece y en su lugar se lee «Al iniciar, esta tarea volverá a usar tus valores generales.». Si la tarea **no tiene** valores propios, pone los de fábrica con «Vuelve a los de fábrica: 25, 5, 15 y 4.», y eso cuenta como un cambio normal. Se deshabilita cuando no hay nada que restablecer. No guarda nada hasta «Iniciar pomodoro». **Botones:** «Cancelar» (secundario) e «**Iniciar pomodoro**» (primario con icono `timer`), que **recibe el foco al abrir**: Enter arranca sin tocar nada más. En escritorio, «Restablecer valores» y su texto van en una fila propia, encima de los dos botones, que quedan alineados a la derecha. **En móvil** la hoja tiene tres partes: cabecera (título y ✕), **cuerpo que se desplaza** (origen, campos, «Guardar los cambios en» y «Restablecer valores») y **pie fijo** con «Iniciar pomodoro» encima de «Cancelar», separado por un borde superior. El alto máximo de la hoja es el alto **visible** de la pantalla, que se achica cuando se abre el teclado: así los dos botones quedan siempre visibles, también a 360 × 640 y con el teclado abierto, y el campo con el foco se desplaza para quedar encima del pie (SDD §2.4). Con errores, «Iniciar pomodoro» se deshabilita (como «Crear cuenta» en P-02). Mientras responde la API: «Iniciando…» con spinner. Esc, «Cancelar» o ✕ (`aria-label` «Cerrar») cierran sin guardar y devuelven el foco al botón que lo abrió. Si la API responde 409 (otra pestaña ya inició uno), el modal se cierra, la lista muestra el pomodoro que corre y sale el mensaje de la API. Sin inicio automático: el descanso y el siguiente pomodoro siempre los empieza el usuario |
| **Menú ⋮ de la tarea** *(1.10; nombre en 1.12)* | Tarea pendiente / completada / con otro pomodoro en curso | Más detalles · **Tomar tiempo** (icono `timer`, abre el modal) · Editar · Eliminar. En una tarea completada no aparece «Tomar tiempo». Si ya hay un pomodoro en curso en otra tarea, aparece deshabilitado con la ayuda «Ya tienes uno en curso». En la tarea del pomodoro en curso se cambia por «Ver pomodoro» |
| **Barra del pomodoro** *(1.10)* | Trabajando / Descanso / Descanso terminado | Fija abajo, **encima** del botón «Nueva tarea» en móvil (la acción principal sigue visible, estándar §1); en escritorio, tarjeta fija abajo a la derecha de 360 px. Los filtros y «Ordenar por» siguen visibles: la barra no reemplaza nada de la lista. **Nunca tapa la última tarea:** barra y «Nueva tarea» van en un solo pie fijo cuyo alto real se reserva al final de la lista (+16 px) y en `scroll-padding-bottom`, también a 360 × 640 y con zoom (SDD §2.4). Contenido: icono + «Trabajando · Pomodoro 2 de 4» (el número dentro del ciclo de 4 del día), título de la tarea (una línea con «…»), cuenta regresiva grande «18:42», barra de avance (`role="progressbar"` con `aria-valuenow` en minutos) y botón secundario «Terminar». La cuenta no se anuncia cada segundo (`aria-live="off"`); el lector de pantalla oye el inicio, los 5 minutos finales y el final. Mientras el permiso de notificaciones esté sin decidir, botón fantasma «Activar avisos» (icono `bell`). En descanso: «Descanso · 5 min» (o «Descanso largo · 15 min») con icono `coffee`, la tarea como «Después: «Pagar arriendo»», la cuenta regresiva y el botón secundario «Saltar descanso» (icono `skip-forward`) en lugar de «Terminar»; fondo, texto y avance en `--color-exito` (§2.6). *(1.14)* **Última fila de la barra:** si el navegador bloqueó el sonido (por ejemplo, después de recargar sin hacer clic), «Sonido bloqueado» en `--color-advertencia` con el icono `volume-x` (no solo color) y el botón secundario «Activar sonido»; «Activar avisos»; y, a la derecha, el botón de icono `volume-2` (`volume-x` si está silenciado) con `aria-label` «Sonido y avisos» («Sonido y avisos (alarmas silenciadas)»). Todos de 44 px de alto; «Activar sonido» y «Activar avisos» en versión compacta (letra `--texto-sm`). Al pulsar «Activar sonido», el foco pasa a la barra antes de que el botón desaparezca y el lector oye «Sonido activado.». La fila se quita al **soltar** el clic, no al presionarlo, para que nada se corra debajo del dedo. **Título de la pestaña:** «18:42 · Enfoque»; en descanso, «Descanso 4:59 · Enfoque»; con el aviso abierto, «Pomodoro completado · Enfoque» o «Descanso terminado · Enfoque» *(nombre en 1.20)* |
| **Confirmar «Terminar»** *(1.10)* | Modal | «¿Terminar el pomodoro?» + «Se guardarán 6 min 18 s en «Pagar arriendo» como interrumpido.» + «Seguir trabajando» (secundario, a la izquierda, con el foco al abrir) / «Sí, terminar» (primario). No es acción de peligro: no se borra nada |
| **Aviso al terminar** *(1.10)* | Pomodoro completado / Descanso terminado / Terminó mientras no estabas | Modal `role="alertdialog"` que **siempre** aparece, haya o no sonido y notificación (RF-49). «Pomodoro completado» + «25 min en «Pagar arriendo». Llevas 2 de 4 para el descanso largo. Te toca un descanso de 5 minutos.» *(desde 1.12, los minutos, el «N de M» y el descanso salen de la copia guardada en la sesión: con 50, 10, 20 y 3, «50 min … Llevas 1 de 3 … descanso de 10 minutos»)* + «Iniciar descanso (5 min)» / «Ahora no» (botones uno encima del otro en móvil, el principal arriba). Al completar el 4.º: «Llevas 4 de 4 para el descanso largo» y «Iniciar descanso largo (15 min)»; el siguiente vuelve a «1 de 4». El ciclo también vuelve a 1 al cambiar el día (RN-12). Descanso terminado: «Descanso terminado» + «Se acabó tu descanso de 5 min. ¿Sigues con «Pagar arriendo»?» + «Iniciar otro pomodoro» (icono `timer`; en la misma tarea, con sus valores; «Iniciando…» mientras responde la API) / «Ahora no»; el icono del encabezado es el cronómetro en `--color-primario-suave`. *(1.14)* El foco empieza en el botón principal; desde tableta los dos botones van en fila con el principal a la derecha. Esc, «Ahora no» y el clic por fuera cierran sin iniciar nada y callan la alarma en todas las pestañas. Después de «Iniciar descanso» o «Iniciar otro pomodoro», el foco va a la barra. Si el aviso no trae el dato del descanso (lo cerró otro equipo), lleva un solo botón, «Entendido». Al volver con un pomodoro vencido: toast de información «Tu pomodoro en «Pagar arriendo» terminó mientras no estabas. Se guardaron 25 min.» Al eliminar o completar la tarea del pomodoro en curso: toast de éxito ««Pagar arriendo» eliminada. Se guardaron los 12 min de su pomodoro.» o ««Pagar arriendo» completada. Se guardaron los 12 min de su pomodoro.» (RN-11) |
| **Modal «Sonido y avisos»** *(1.14)* | Normal / silenciado / sonido bloqueado / permiso sin decidir, concedido o denegado | Modal estrecho (440 px desde tableta) con título «Sonido y avisos» y ✕. **Volumen de las alarmas:** control deslizante de 0 a 100 de 5 en 5, de 44 px de alto, con el valor «70 %» a la derecha (`<output>`, números tabulares) y `aria-valuetext` «70 %»; con las flechas del teclado sube o baja 5. **«Silenciar las alarmas»** (casilla de 20 px en una fila de 44 px). Debajo, un texto en `--color-texto-secundario` que dice qué pasará: «Las alarmas suenan al terminar el trabajo y el descanso, hasta que respondas (máximo 30 segundos).», «Las alarmas están silenciadas. El aviso en pantalla sale igual.» o «El navegador bloqueó el sonido hasta que hagas clic en la página.». **Probar sonido:** dos botones secundarios con icono `play`, «Fin del trabajo» y «Fin del descanso», que suenan una vez con el volumen elegido. **Avisos del sistema** (separado por un borde): el estado («Te avisa aunque estés en otra pestaña o programa. El navegador te pedirá permiso.», «Activados: …» o «Bloqueaste los avisos para este sitio. Puedes permitirlos desde el candado de la barra de direcciones.») y el botón «Activar avisos» mientras el permiso esté sin decidir. Botón primario «Listo», que recibe el foco al abrir. Los cambios se aplican y se guardan al instante en este navegador: no hay «Cancelar», y el clic por fuera lo cierra (RF-38). Se abre desde el altavoz de la barra y desde el altavoz de la **cabecera** (botón de icono de 44 × 44 a la izquierda de «Cerrar sesión», `aria-label` «Sonido y avisos»), para probar el sonido antes del primer pomodoro |
| **Tiempo invertido** *(1.10)* | Con sesiones / sin sesiones | En «Más detalles», debajo de las fechas: «Tiempo invertido» → «1 h 21 min» y debajo «en 4 pomodoros (3 completados)». Sin sesiones: «Aún sin pomodoros». En la tarea del pomodoro en curso, el botón cambia a «Ver pomodoro», que lleva a la barra. Botón primario «Tomar tiempo» en tareas pendientes, que abre el modal *(nombre en 1.12)* |
| **Exportar tiempos** *(1.10)* | Modal con resumen / sin sesiones en el rango / descargando | Se abre con el botón secundario «Exportar tiempos» (icono `download`) junto al título «Mis tareas». Campos «Desde» y «Hasta» (por defecto, del 1 del mes a hoy; help text «Máximo un año»), formato con dos opciones de radio: «CSV para Excel» (por defecto) / «JSON». Resumen en vivo: «12 sesiones · 5 h 0 min». Botón primario «Descargar 12 sesiones». Sin sesiones: «No hay pomodoros en estas fechas» y el botón deshabilitado. *(1.15, implementado)* El foco empieza en «Desde». Cada formato es una tarjeta que se toca entera: la elegida lleva borde de 2 px **y** fondo `primario-suave`, no solo color. Las fechas se validan al instante con los textos del servidor («Hasta: No puede ser anterior a «Desde» (2026-12-20).», «Hasta: El rango admite máximo 366 días (tiene 709).»), con icono, debajo de «Ambos días incluidos. Máximo un año.»; con error no hay resumen y «Descargar» queda deshabilitado. Mientras se cuenta: «Contando tus sesiones…» con spinner. Sesión vencida: alerta de error en el modal, «Tu sesión venció. Inicia sesión de nuevo para descargar tus tiempos.» con el enlace «Iniciar sesión», y las fechas siguen ahí. Al descargar, el modal se cierra, el foco vuelve a «Exportar tiempos» y sale el toast de éxito «Descargaste 12 sesiones en tiempos-2026-12-01-a-2026-12-21.csv.». El clic por fuera, ✕, «Cancelar» y Esc cierran (no hay nada que guardar). A 360 px, «Cancelar» con su ancho natural y «Descargar 12 sesiones» con el resto, en una sola línea |

### 5.1 Foco y teclado
- Todo elemento interactivo muestra un **contorno de foco visible**: 2 px sólido color primario con separación de 2 px (`:focus-visible`).
- Orden de tabulación lógico: barra superior → "Nueva tarea" → buscador → filtros y orden → lista → paginación.
- Dentro de cada fila o tarjeta *(1.11)*: casilla de completar → (en móvil, la tarjeta, que abre «Más detalles») → «Tomar tiempo» o el tiempo restante → ⋮.
- En el modal «Tomar tiempo» *(1.12)*: el foco empieza en «Iniciar pomodoro»; con Tab se recorre en el orden visual: ✕ → Trabajo → Descanso → Descanso largo → Descanso largo cada → (si hay cambios) las dos opciones de guardar → Restablecer valores → Cancelar → Iniciar pomodoro. El foco no sale del modal mientras está abierto. El botón deshabilitado también recibe el foco, para que se lea su motivo.
- En el inicio de sesión y el registro *(1.11)*: (en el registro, nombre →) correo → contraseña → ojo → botón principal. Con la demo encendida *(1.19)*, «Probar la demo» va después del botón principal (en el registro cerrado, es el primero).
- En una cuenta demo *(1.19)*: la banda no recibe foco (solo informa). «Salir de la demo» abre su confirmación con el foco en «Seguir en la demo»; en «La demo terminó» el foco empieza en «Probar otra demo» y Tab solo recorre sus dos botones.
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
| P-01 | Inicio de sesión | Móvil y escritorio; con error de credenciales; ojo para mostrar la contraseña *(1.11; mockup móvil en 1.12)*; sin «Regístrate» con el registro cerrado *(1.18)* | RF-04, RF-05, RF-30, RF-37 |
| P-02 | Registro | Móvil y escritorio; con errores de validación en tiempo real; ojo para mostrar la contraseña *(1.11; mockup móvil en 1.12)*; estado «Registro cerrado» sin formulario *(1.18, RF-53)* | RF-01 a RF-03, RF-30, RF-37, RF-53 |
| P-13 | Demo *(1.19)* | P-01 y P-02 (registro cerrado) con «Probar la demo», al pulsar y con error; lista con la banda normal y faltando 5 minutos, a 360, 768 y 1280 px; confirmar «Salir de la demo»; aviso «La demo terminó» | RF-55, RF-59 |
| P-03 | Lista de tareas | Móvil y escritorio; con tareas pendientes, completadas y vencidas; buscador y orden; estado cargando (skeleton); botón «Tomar tiempo» visible, sin pomodoro y con uno en curso *(1.11; nombre en 1.12)* | RF-11, RF-12, RF-18, RF-25, RF-26, RF-31 a RF-33, RF-36, RF-48 |
| P-04 | Lista vacía | Sin tareas / sin resultados del filtro / sin resultados de la búsqueda | RF-31, RF-36 |
| P-05 | Crear y editar tarea | Modal con help text, contador y errores de validación | RF-10, RF-14, RF-20 a RF-24 |
| P-06 | Más detalles y confirmar eliminación | Modales | RF-13, RF-16, RF-32 |
| P-07 | Mensajes | Toasts de éxito y de error | RF-34 |
| P-08 | Páginas de error | 404, 401 (sesión expirada), 403 (token CSRF no válido: "Tu sesión no es válida. Recarga la página."), 500, 503 (mantenimiento) y sin conexión | RNF-20 |
| P-09 | Iniciar pomodoro y pomodoro en curso *(1.10)* | Móvil: menú ⋮ con «Iniciar pomodoro»; lista con la barra del pomodoro (con filtros y orden); final de la lista a 360 × 640. Escritorio: tabla con la tarjeta del pomodoro y el menú ⋮ de otra tarea con «Iniciar pomodoro» deshabilitado | RF-40, RF-41, RF-48, RNF-22 |
| P-10 | Terminar, completado y descanso *(1.10)* | Móvil: confirmar «Terminar», aviso «Pomodoro completado», barra de descanso y aviso de «terminó mientras no estabas» | RF-43, RF-44, RF-49, RN-10 |
| P-11 | Tiempo invertido y exportar tiempos *(1.10)* | Móvil: «Más detalles» con tiempo invertido; modal «Exportar tiempos» | RF-13, RF-46, RF-47 |
| P-12 | Modal «Tomar tiempo» *(1.12)* | Escritorio: al abrir una tarea con valores propios (foco en «Iniciar pomodoro») y con un valor cambiado y un error. Móvil: hoja inferior con valores cambiados y «Guardar los cambios en»; a 360 × 640 con el cuerpo desplazado y los botones visibles; a 360 × 640 con el teclado abierto | RF-50, RF-51, RN-13 |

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

**Botón «Iniciar» visible (1.11), 2026-12-24:** sección «Paso 3 · Botón «Iniciar» visible en la lista» del mismo lienzo, con 4 mockups **por aprobar**:
- lista sin pomodoro, escritorio y móvil: «Iniciar» en las pendientes (en escritorio, uno con el foco) y ninguno en la completada;
- lista con el pomodoro en curso, escritorio y móvil: «18:42» en «Pagar arriendo» y «Iniciar» deshabilitado en las demás; en escritorio, el globo con el motivo; en móvil, el motivo al lado del botón.

Los mockups aprobados de P-03 y P-09 no se tocaron, para poder compararlos.

✓ **Eduar aprobó la idea (2026-12-24) con cambios (1.12):** el botón se llama «Tomar tiempo» y abre un modal. Los 4 mockups de la lista se actualizaron con el nombre y la columna de 208 px. Sección nueva «Paso 3 · Modal «Tomar tiempo» y ojo de la contraseña», **por aprobar**:
- P-12 escritorio al abrir (foco en «Iniciar pomodoro») y con un valor cambiado y un error;
- P-12 móvil con valores cambiados y «Guardar los cambios en»;
- P-01 móvil con el ojo (contraseña oculta, el ojo con el foco) y P-02 móvil con el ojo (contraseña visible).

✓ **Aprobados por Eduar el 2026-12-24** con dos ajustes ya aplicados en el lienzo: el texto de «Restablecer valores» dice a cuáles vuelve (en escritorio, una tarea con valores propios), y dos mockups nuevos del modal en móvil a 360 × 640, desplazado y con el teclado abierto. ✓ **Esos dos, aprobados por Eduar el 2026-12-26** (1.13).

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
| G-01 | Nombre visible del producto | **Aprobado (15 dic 2026):** "Tareas". **Cambiado por Eduar (29 dic 2026):** "Enfoque", sección 1.1 |
| G-02 | Color primario | **Aprobado (9 dic 2026):** base de neutros cálidos + acento terracota `#B23A1E` (opción A) |
| G-03 | Fuente | **Aprobado (15 dic 2026):** Inter, alojada localmente en `public/fonts/` (funciona sin internet) |
| G-04 | Mostrar "por Shonna Tech" | **Aprobado (9 dic 2026):** debajo del logo en login/registro y en el pie de página. Objetivo: que el repositorio público y la app muestren los proyectos de Eduar y de Shonna Tech |
| G-05 | Crear y editar en modal o en panel lateral | Modal (hoja inferior en móvil) — aprobado con los wireframes (9 dic 2026) |
| G-06 | Herramienta de mockups | Lienzo de diseño de Claude — usado para los wireframes aprobados (9 dic 2026) |
| G-07 | Cómo distinguir el botón Eliminar del primario terracota | **Aprobado (9 dic 2026):** error en carmesí `#BE123C` + icono de papelera en el botón Eliminar |
| G-08 | Logo | **Aprobado (9 dic 2026):** "T" con check. **Cambiado por Eduar (29 dic 2026):** «anillo de enfoque», sección 1.3; aprobado en pantalla el mismo día |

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
| G-01 | ~~Nombre visible~~ **Resuelta (15 dic 2026):** "Tareas"; cambiada a "Enfoque" el 29 dic 2026 | — | §1.1 |
| G-03 | ~~Fuente~~ **Resuelta (15 dic 2026):** Inter alojada localmente | — | §3.1 |
