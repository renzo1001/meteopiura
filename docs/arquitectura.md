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
