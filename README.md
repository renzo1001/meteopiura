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

## Las 6 pestañas

La portada dice primero lo urgente: alerta de ríos y lluvia, aviso oficial
del SENAMHI, qué hacer, teléfonos de emergencia y el pronóstico de mañana.

1. **Lluvia** — lluvia en vivo, radar UDEP con su clave de colores,
   satélite GOES-19, Windy, lluvia acumulada y aeropuertos.
2. **Temperatura** — estaciones UDEP y SENAMHI, y aeropuertos.
3. **Ríos** — resumen de alertas, mapa y una tarjeta por punto con una
   frase, el dato más reciente y su hora. El gráfico y las fuentes están en
   «Ver gráfico y detalles». Presas Poechos, San Lorenzo y Tinajones.
4. **Pronóstico** — cinco días en palabras; la comparación de los modelos
   europeo y de EE. UU. queda plegada.
5. **Dengue** — casos por departamento (CDC-MINSA), tabla y mapa.
6. **Info** — qué es El Niño y cómo está ahora (ENFEN), qué hacer según el
   color de la alerta, fuentes, método, glosario y aviso legal.

Reglas de alerta y esquemas de datos: `docs/arquitectura.md`.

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

- `index.html` — estructura de la página. `css/styles.css`, `js/*.js` — estilo y lógica.
- `data/avisos.json` (avisos SENAMHI) y `data/nino.json` (estado ENFEN).
- `sw.js` — abre la web sin señal con la última versión guardada.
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
