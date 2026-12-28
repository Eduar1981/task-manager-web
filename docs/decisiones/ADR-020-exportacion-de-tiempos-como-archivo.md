# ADR-020: Exportación de tiempos como archivo descargable

- Fecha: 2026-12-21   - Estado: **Aceptada** (2026-12-26). Mockup P-11 aprobado el 2026-12-21; columnas y decimales aprobados por Eduar el 2026-12-26
- Excepción a: ADR-011 (toda respuesta con `responderExito` / `responderError`)
- Requisitos: RF-46, RNF-21

## Contexto
Eduar quiere llevar el tiempo de cada pomodoro a su hoja de tiempos. Lo natural es un archivo que abra en Excel (CSV) y otro que otro programa pueda leer (JSON).

En todo el proyecto, la API responde con el mismo formato: `{ ok, mensaje, datos, meta, errores }` (ADR-011). Un archivo para Excel no puede tener ese sobre.

Abrir un CSV en Excel trae dos trampas conocidas:
- **Tildes dañadas:** Excel en Windows abre un CSV sin BOM con la codificación del sistema, no con UTF-8, y «Diseño» se ve como «DiseÃ±o».
- **Inyección de fórmulas (CSV Injection, OWASP):** si un campo empieza por `=`, `+`, `-` o `@`, Excel lo trata como fórmula. Un título de tarea como `=HYPERLINK("http://sitio-malo","Clic")` se convertiría en un enlace activo dentro del archivo.
- **Decimales:** Excel en español (es-CO) usa la coma como separador decimal y, por eso mismo, el punto y coma para separar columnas. Un `0.4167` con punto lo leería como texto o como otra cifra, y no se podría sumar.

## Decisión
1. `GET /api/v1/pomodoros/exportar?formato=csv|json&desde=&hasta=` responde **el archivo**, sin el sobre:
   - cabecera `Content-Disposition: attachment; filename="tiempos-2026-12-01-a-2026-12-21.csv"`, más `Cache-Control: no-store`;
   - los **errores** (400, 401, 503) siguen siendo JSON con `responderError`, como en todo el proyecto.
2. **CSV**
   - Codificación UTF-8 **con BOM** (los bytes `EF BB BF` al principio), separador `;` (el que usa Excel en español) y líneas terminadas en `\r\n`.
   - Columnas *(aprobadas por Eduar el 2026-12-26; reemplazan a `…;Tarea;Duración;Segundos;Resultado;Estado de la tarea`)*: `Fecha;Hora de inicio;Hora de fin;Minutos;Horas;Tarea;Estado de la tarea;Resultado`.
   - Fechas en hora de Colombia (`2026-12-21`, `09:00:00`). «Fecha» es el día en que **empezó** la sesión, como el rango y el ciclo del día: una sesión de 23:50 a 00:15 sale con ese día y «Hora de fin» `00:15:00`.
   - **Minutos con 2 decimales y Horas con 4**, con **coma decimal**, sin separador de miles y **sin comillas**, para que Excel los tome como números: `25,00;0,4167`. Con 2 decimales en las horas, 25 min darían 0,42 h y 12 pomodoros sumarían 5,04 h en vez de 5,00; con 4 suman 5,0004 y en Excel se pueden mostrar con 2. Se redondea con enteros (centésimas de minuto = segundos × 5 / 3, diezmilésimas de hora = segundos × 25 / 9), sin decimales binarios.
   - La fecha y las horas también van sin comillas, para que Excel las reconozca; los textos van legibles («Completado», «Interrumpido», «Pendiente», «Completada», «Eliminada»).
   - Cada campo de texto va entre comillas dobles, y las comillas internas se duplican. Así un `;` o un salto de línea en el título quedan dentro de su columna. El encabezado va sin comillas: son nombres fijos.
   - Si un texto empieza por `=`, `+`, `-` o `@` **aunque tenga espacios antes** (`  =1+1`), o por tabulador o retorno de carro, se le antepone un apóstrofo `'`. Excel lo muestra como texto y no lo ejecuta.
   - Sin fila de totales, para que el archivo se pueda importar tal cual.
3. **JSON:** `{ "exportado_en", "desde", "hasta", "total_sesiones", "total_segundos", "sesiones": [ … ] }`, con los mismos datos en campos sin tildes: `fecha`, `inicio` y `fin` (ISO 8601 con `-05:00`), `duracion_segundos` (el dato **exacto**), `duracion_minutos` y `duracion_horas` (números con punto y el mismo redondeo del CSV), `tarea`, `tarea_id`, `estado_tarea` y `resultado` (con los códigos de la API: `pendiente`, `completada`, `eliminada`; `completado`, `interrumpido`). No necesita la protección contra fórmulas: no lo abre una hoja de cálculo.
   - Un rango sin sesiones responde 200: el CSV con solo el encabezado y el JSON con la lista vacía. El modal no deja llegar a ese caso: lo avisa y deshabilita «Descargar».
4. En el navegador se descarga con `fetch` + `Blob` + un enlace temporal con `download`, no con un enlace directo a la API. Así un 401 o un 400 se muestran como aviso en la página, en lugar de dejar al usuario frente a un JSON crudo. El 401 se muestra **dentro del modal** («Tu sesión venció. Inicia sesión de nuevo para descargar tus tiempos.» + «Iniciar sesión»), sin llevar a la página 401: las fechas elegidas siguen a la vista.
5. La lógica del CSV vive en `src/helpers/csv.js` (BOM, `;`, comillas, coma decimal y protección) y la fila de cada sesión en `src/helpers/tiempos.js`, separadas del controlador, para probarlas por sí solas.

## Alternativas descartadas
- **Generar `.xlsx`:** exige una librería que hay que instalar, actualizar y auditar. Excel abre bien el CSV con BOM y `;`.
- **Mandar el CSV dentro de `datos` como texto:** obliga al navegador a armar el archivo y no sirve para descargarlo con un enlace o con curl.
- **Quitar los caracteres peligrosos del título:** cambiaría el texto que escribió el usuario (estándar UI/UX §5.0). El apóstrofo lo conserva y solo evita que se ejecute.

## Consecuencias
- La única respuesta de la API sin el sobre `{ ok, datos }`; queda anotada en `api.md` y en el SDD §5.
- Las pruebas revisan los bytes: el BOM, el `;`, las comillas, la coma decimal y el `'` delante de `=`, `+`, `-` y `@` (también con espacios antes). También la suma de Minutos y Horas frente a los segundos exactos.
- **Comprobado en Excel 16 es-CO (2026-12-26):** fechas, horas, minutos y horas se leen como números y se pueden sumar; ninguna celda queda con fórmula; el apóstrofo se **ve** delante de un título como `=1+1`. En un CSV de control **sin** la protección, Excel sí ejecutó `=1+1`, `+1+1` y `-1+1` (aunque estuvieran entre comillas); `  =1+1` con espacios no lo ejecutó esta versión, pero se protege igual porque otros programas pueden quitar los espacios al importar.
- El archivo depende de la configuración regional: en un Excel configurado con punto decimal, los minutos y las horas se leerían mal. Es el caso de Eduar (es-CO); si cambia, se agrega una opción de formato.
- Si otros programas leen el CSV, deben saltarse el BOM (la mayoría lo hace solo).

## Documentos actualizados
`02-srs.md` 1.6 (RF-46, RNF-21), `03-sdd.md` 1.17 (§5, §6). Aceptada con las columnas nuevas: `02-srs.md` 1.11 (RF-46, RNF-21), `03-sdd.md` 1.24 (§2.4, §3, §5, §6, §9), `04-guia-diseno.md` 1.15 y `api.md` 1.10.
