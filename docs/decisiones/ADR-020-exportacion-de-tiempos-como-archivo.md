# ADR-020: Exportación de tiempos como archivo descargable

- Fecha: 2026-12-21   - Estado: Propuesta (se acepta con el mockup de la iteración 11)
- Excepción a: ADR-011 (toda respuesta con `responderExito` / `responderError`)
- Requisitos: RF-46, RNF-21

## Contexto
Eduar quiere llevar el tiempo de cada pomodoro a su hoja de tiempos. Lo natural es un archivo que abra en Excel (CSV) y otro que otro programa pueda leer (JSON).

En todo el proyecto, la API responde con el mismo formato: `{ ok, mensaje, datos, meta, errores }` (ADR-011). Un archivo para Excel no puede tener ese sobre.

Abrir un CSV en Excel trae dos trampas conocidas:
- **Tildes dañadas:** Excel en Windows abre un CSV sin BOM con la codificación del sistema, no con UTF-8, y «Diseño» se ve como «DiseÃ±o».
- **Inyección de fórmulas (CSV Injection, OWASP):** si un campo empieza por `=`, `+`, `-` o `@`, Excel lo trata como fórmula. Un título de tarea como `=HYPERLINK("http://sitio-malo","Clic")` se convertiría en un enlace activo dentro del archivo.

## Decisión
1. `GET /api/v1/pomodoros/exportar?formato=csv|json&desde=&hasta=` responde **el archivo**, sin el sobre:
   - cabecera `Content-Disposition: attachment; filename="tiempos-2026-12-01-a-2026-12-21.csv"`, más `Cache-Control: no-store`;
   - los **errores** (400, 401, 503) siguen siendo JSON con `responderError`, como en todo el proyecto.
2. **CSV**
   - Codificación UTF-8 **con BOM** (los bytes `EF BB BF` al principio), separador `;` (el que usa Excel en español) y líneas terminadas en `\r\n`.
   - Columnas: `Fecha;Hora de inicio;Hora de fin;Tarea;Duración;Segundos;Resultado;Estado de la tarea`.
   - Fechas en hora de Colombia (`2026-12-21`, `09:00:00`); duración como `0:25:00`; textos legibles («Completado», «Interrumpido», «Pendiente», «Completada», «Eliminada»).
   - Cada campo de texto va entre comillas dobles, y las comillas internas se duplican.
   - Si un texto empieza por `=`, `+`, `-`, `@`, tabulador o retorno de carro, se le antepone un apóstrofo `'`. Excel lo muestra como texto y no lo ejecuta.
   - Sin fila de totales, para que el archivo se pueda importar tal cual.
3. **JSON:** `{ "exportado_en", "desde", "hasta", "total_sesiones", "total_segundos", "sesiones": [ … ] }`, con los mismos datos en campos sin tildes (`fecha`, `inicio`, `fin`, `tarea`, `tarea_id`, `duracion_segundos`, `resultado`, `estado_tarea`). No necesita la protección contra fórmulas: no lo abre una hoja de cálculo.
4. En el navegador se descarga con `fetch` + `Blob` + un enlace temporal con `download`, no con un enlace directo a la API. Así un 401 o un 400 se muestran como aviso en la página, en lugar de dejar al usuario frente a un JSON crudo.
5. La lógica del CSV vive en `src/helpers/csv.js`, separada del controlador, para probarla por sí sola.

## Alternativas descartadas
- **Generar `.xlsx`:** exige una librería que hay que instalar, actualizar y auditar. Excel abre bien el CSV con BOM y `;`.
- **Mandar el CSV dentro de `datos` como texto:** obliga al navegador a armar el archivo y no sirve para descargarlo con un enlace o con curl.
- **Quitar los caracteres peligrosos del título:** cambiaría el texto que escribió el usuario (estándar UI/UX §5.0). El apóstrofo lo conserva y solo evita que se ejecute.

## Consecuencias
- La única respuesta de la API sin el sobre `{ ok, datos }`; queda anotada en `api.md` y en el SDD §5.
- Las pruebas revisan los bytes: el BOM, el `;`, las comillas y el `'` delante de `=`, `+`, `-` y `@`.
- Si otros programas leen el CSV, deben saltarse el BOM (la mayoría lo hace solo).

## Documentos actualizados
`02-srs.md` 1.6 (RF-46, RNF-21), `03-sdd.md` 1.17 (§5, §6).
