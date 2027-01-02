# Arquitectura de MeteoPiura 2.0 — 30 dic 2026

Web estática modular, sin build, en Cloudflare Pages (meteopiura.pages.dev) con espejo GitHub Pages. Repo `renzo1001/meteopiura`, rama `main`. Publicada el 30 dic 2026 (commit 3f4727aa).

## Mapa de archivos
- `index.html` (~620 líneas): solo estructura HTML.
- `css/styles.css`: sistema visual completo, claro + oscuro.
- `js/data.js`: SNAPSHOT offline, reglas de negocio, fetch paralelo, población proyectada INEI 2026 (tasas dengue por 100 mil hab.).
- `js/charts.js`: gráficos SVG interactivos al tacto/cursor.
- `js/map.js`: mapas Leaflet (ríos, canales, presas, red de estaciones).
- `js/share-card.js`: generador Canvas «Resumen en imagen» con marca @renzo.phd.
- `js/app.js`: Hero contextual, modo claro/oscuro, vistas y render.
- `assets/renzophd-badge.png`, `assets/renzophd-pill.png`, `assets/renzophd-mark.png`: logos @renzo.phd. No borrar ni sobrescribir.

## Datos en vivo (raw.githubusercontent.com, cache no-store + localStorage + SNAPSHOT)
`data/data.json`, `data/rivers.json`, `data/intensity.json`, `data/goes.json`, `data/dengue.json`.

### data/dengue.json
Esquema: `{updated, checked, t, t1, t2, departamentos[], weekly{departamento:[...]}, windows{week,fortnight,month,months2,year}, sourceNote}`. Una línea por departamento y por entrada de weekly. js/app.js actualiza fechas, textos de corte, etiquetas windows, tasas por 100 mil hab. y notas desde este JSON.

## Reglas para tareas automáticas
1. Ninguna tarea automática edita `index.html`, `css/styles.css` ni `js/*.js`. Cloudflare solo reconstruye cuando Renzo cambia diseño/código.
2. Dengue (10:00 y 18:00 Perú): si hay reporte nuevo CDC-MINSA, leer fresco `data/dengue.json`, rotar t->t1->t2, actualizar departamentos/weekly/windows/updated/checked/sourceNote, validar JSON, subir siempre con `[CF-Pages-Skip]`.
3. Foto de respaldo diaria 12:00 Perú: desactivada el 30 dic 2026 (localStorage + JSON en vivo la hacen innecesaria).
4. Resto sin cambios, solo JSON/media con `[CF-Pages-Skip]`: sync.py, VM SENAMHI 30 min, PHISIS, PECHP/COER, GORE, Reservorios (solo `data/rivers.json`).

## Cambios de claridad — 2 ene 2027
Mismas 6 pestañas y mismo orden. Cambia la presentación, las reglas de alerta y se añaden dos JSON.

### Archivos nuevos
- `data/avisos.json`: avisos meteorológicos oficiales del SENAMHI cargados a mano o por respaldo. Esquema: `{updated, nota, avisos[{num, title, start, end, level, level_label, depts[], url}]}`. `level`: `r`, `o` o `y`. `start` y `end` en `AAAA-MM-DD`. La web junta este archivo con `senamhi_avisos` de `data.json`, quita repetidos por número y **oculta los vencidos** (`end` anterior a hoy en Lima).
- `data/nino.json`: estado de El Niño según el ENFEN. Esquema: `{updated, estado, nivel, comunicado, fecha, proximo, proximo_iso, url, puntos[]}`. Se actualiza con cada comunicado.
- `sw.js`: abre la web sin señal. Con conexión siempre usa la versión de internet. No guarda `data/*.json` (eso lo hace localStorage).

### Reglas de alerta (js/data.js)
- `semaforo(depto)` decide nivel y texto. Lo usan la portada y la imagen para compartir: no duplicar ese cálculo.
- Manda la alerta más grave (`peorAlerta`); a igual nivel, la lectura más reciente.
- Una lectura de más de 24 h (`LECTURA_VIEJA_H`) nunca se muestra como "ahora" ni como "normal". Un rojo viejo se mantiene, con su antigüedad.
- Entre el 90 % y el 100 % del nivel amarillo se avisa «muy cerca del nivel amarillo».
- `fmtFlow`: 1.999 · 65,3 · 2,70 (sin decimales innecesarios).
- Si el COER clasifica un río más grave que el umbral de la web (`pechp.level`), la tarjeta lo dice.

### Tarjetas de río
Cada tarjeta muestra lugar, color, frase, número, hora y barra. El gráfico, las fuentes y «Compartir» van dentro de `<details class="flow-more">`, que recuerda si estaba abierto. Las horas salen de `phisis.time`, `pechp.time` y `date`: **si falta la hora o está mal escrita, la lectura cuenta como vieja**. Formato: `1 ene, 18:00` o `1 ene 2027, 18:00`.

### Avisos del SENAMHI
La página `main.php?...p=aviso-meteorologico` redirige desde mediados de diciembre al Observatorio y ya no trae `AVMET_FILAS`. Mientras no haya una fuente automática nueva, los avisos se cargan en `data/avisos.json`.

### Reglas añadidas para tareas automáticas
5. `data/avisos.json` y `data/nino.json` se suben con `[CF-Pages-Skip]`, como los demás JSON.
6. Si una fuente falla, el `status` debe decirlo; nunca dejar `ok` con datos viejos.
7. Antes de cambiar código, partir de la última versión de `main`.

### Tarjetas de río y luz de dato reciente (2 ene 2027, segunda entrega)
- Valor, hora y tendencia salen solo arriba. La fuente va una vez, al pie. No repetirlos en `note`: la web quita las frases que empiezan por «Sobre el umbral».
- «Datos comprobados» (`riversUpdated`) se muestra una vez, al inicio de Ríos.
- `luzVivo()` enciende la luz roja según la hora real de la lectura: lluvia hasta 2 h («En vivo»), ríos hasta 3 h («Dato reciente»). Se apaga sola. No se enciende con promedios diarios del GORE.
- `value` es el dato del informe diario del GORE. La lectura del SENAMHI va en `phisis`. Si `value` es una copia de `phisis.value`, la web no lo atribuye al GORE.
- En los gráficos, un hueco de más de 12 h se dibuja a trazos. Al cargar lecturas nuevas, añadir a `series` también las horas intermedias si la fuente las publica.
