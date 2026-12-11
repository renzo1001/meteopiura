# MeteoPiura — Tumbes, Piura y Lambayeque: lluvia, ríos y alertas hoy

Web para consulta en el celular, pensada para ciudadanos no expertos de
Tumbes, Piura y Lambayeque. **Sitio no oficial**: recoge datos de fuentes
oficiales, académicas y de terceros (UDEP, GORE Piura, PECHP, SENAMHI,
NOAA/NASA, Open-Meteo, Windy, CDC-MINSA) y los muestra con su crédito y
su enlace. No pertenece a ninguna de esas instituciones y no sustituye
los avisos oficiales.

- **Cloudflare Pages (producción):** `https://meteopiura.pages.dev`
- **GitHub Pages (espejo):** `https://renzo1001.github.io/meteopiura/`
- **Dominio propio (opcional, futuro):** `meteopiura.pe`

## Las 7 pestañas

1. **Lluvia** — semáforo ciudadano con avisos oficiales SENAMHI, lluvia
   en vivo (intensidad mm/h + Top 5 horas más intensas), totales diarios
   (UDEP y SENAMHI), aeropuertos (METAR), radar UDEP (foto + animación
   rápida MP4), satélite GOES-19 Costa Norte (foto + animación 3 h) y
   satélite Windy.
2. **Temp.** — temperatura actual de las estaciones UDEP, estaciones
   SENAMHI con dato en vivo (deduplicadas) y aeropuertos METAR.
3. **Ríos** — mapa departamental interactivo (Leaflet + Esri Topo +
   cauces reales de OpenStreetMap) y tarjetas con el dato más fresco
   siempre en grande para los ríos Piura, Chira, Tumbes, La Leche y
   Chancay-Lambayeque (25 puntos entre PHISIS, PECHP y GORE), canales
   desplegables y presas Poechos, San Lorenzo y Tinajones.
4. **Dengue** — casos acumulados por departamento (CDC-MINSA, Sala
   Situacional Diaria), tabla nacional y mapa del Perú siempre visibles.
5. **Pronóstico** — tablas directas de lluvia y temperatura por ciudad
   (modelos ECMWF y GFS vía Open-Meteo) y verificación móvil de 30 días
   «¿Quién acertó más?» para Piura ciudad.
6. **Fuentes** — fuentes y método de cada dato.
7. **Legal** — aviso legal.

## Actualización automática y estructura

- **GitHub Actions (`.github/workflows/update.yml` + `scripts/sync.py`, cada 30 min):**
  sincroniza UDEP (`api/latest` e histórico), Open-Meteo, METAR y radar
  UDEP (convierte la animación de 3 h a MP4 H.264 24-bit en la rama
  huérfana `media` para no inflar el historial de `main`). Escribe
  `data/data.json` con `[CF-Pages-Skip]`.
- **Agentes programados (Coco / Muse):**
  - `scripts/senamhi_vm_fetch.py` cada 30 min: lluvia diaria SENAMHI,
    intensidades (`data/intensity.json`), avisos oficiales y satélite
    GOES-19 (`data/goes.json`).
  - PHISIS (cada 2 h), PECHP (cada 1–4 h), GORE (9×/día) y reservorios
    (2×/día) actualizan exclusivamente `data/rivers.json` con
    `[CF-Pages-Skip]`.
  - Dengue (2×/día laborable) y foto de respaldo diaria actualizan el
    `SNAPSHOT` de `index.html`.
- **Plan gratuito Cloudflare Pages (500 builds/mes):** la página lee los
  JSON vivos desde `raw.githubusercontent.com` (`data.json`,
  `rivers.json`, `intensity.json`, `goes.json`), por lo que los commits
  de datos llevan `[CF-Pages-Skip]` y solo los cambios de interfaz en
  `index.html` o `css/styles.css` disparan un build.

## Archivos principales

- `index.html` — aplicación completa (HTML + JS + `SNAPSHOT` offline).
- `css/styles.css` — estilos y capa visual `#skin`.
- `data/data.json`, `data/rivers.json`, `data/intensity.json`, `data/goes.json` — datos vivos.
- `data/rios_geo.json`, `data/peru_departamentos.geojson` — geometrías de mapas (carga diferida).
- `scripts/sync.py`, `scripts/senamhi_vm_fetch.py` — sincronizadores.
- `.github/workflows/update.yml` — workflow de actualización automática.

## Licencia y contacto

MIT — ver `LICENSE`. Copyright (c) 2026 Renzo García Farfán.

Renzo García Farfán · Instagram
[@renzo.phd](https://www.instagram.com/renzo.phd/) · LinkedIn
[Renzo García Farfán](https://www.linkedin.com/in/renzogarciafarfan/)
