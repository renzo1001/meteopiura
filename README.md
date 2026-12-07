# MeteoPiura — Tumbes, Piura y Lambayeque: lluvia, ríos y alertas hoy

Web para consulta en el celular, pensada para ciudadanos no expertos de
Tumbes, Piura y Lambayeque. **Sitio no oficial**: recoge datos de fuentes
oficiales, académicas y de terceros (UDEP, GORE Piura, SENAMHI, NOAA,
Open-Meteo, ENFEN, CDC-MINSA) y los muestra con su crédito y su enlace.
No pertenece a SENAMHI, INDECI, UDEP, GORE Piura, NOAA ni ENFEN, y no
sustituye los avisos oficiales.

- **GitHub Pages:** `https://renzo1001.github.io/meteopiura/`
- **Cloudflare Pages:** `https://meteopiura.pages.dev`
- **Dominio propio (opcional, futuro, aún no comprado):** `meteopiura.pe`
  (S/ 110 al año en Punto.pe; no se vende en Cloudflare).

## Las 7 pestañas

1. **Lluvia** — lluvia en vivo (intensidad mm/h, SENAMHI) y totales
   diarios (UDEP y SENAMHI), aeropuertos (METAR), radar UDEP y satélite
   Windy.
2. **Temp.** — temperatura actual de las estaciones UDEP y de las
   estaciones SENAMHI con dato en vivo.
3. **Ríos** — caudales y niveles de los ríos Piura, Chira y Tumbes y de
   los canales, con umbrales de alerta (PHISIS por hora e informe diario
   del GORE Piura), y volúmenes de las presas Poechos, San Lorenzo y
   Tinajones.
4. **Dengue** — casos acumulados por departamento (CDC-MINSA, Sala
   Situacional Diaria) y mapa nacional.
5. **5 días** — pronóstico de lluvia y temperatura por ciudad, modelos
   ECMWF y GFS (Open-Meteo).
6. **Fuentes** — fuentes y método de cada dato.
7. **Legal** — aviso legal.

Al inicio de la página, un **semáforo ciudadano** resume la situación
del departamento elegido (Normal / Vigilancia / Peligro / Alerta alta /
Sin datos suficientes), calculado con los ríos con umbral y la lluvia
diaria. Las presas no entran en el semáforo. La escala de lluvia diaria
es orientativa y propia de MeteoPiura; no sustituye las categorías
oficiales del SENAMHI.

## Qué se actualiza solo y qué es manual

- **Automático, cada 15 minutos:** lluvia y temperatura de las estaciones
  UDEP, pronóstico Open-Meteo (ECMWF y GFS), reportes METAR de aeropuertos
  (NOAA Aviation Weather Center) y radar de lluvia UDEP.
- **Automático, cada 30 minutos (desde la computadora de Coco):** lluvia
  diaria del SENAMHI e intensidades en vivo (los endpoints diarios del
  SENAMHI no responden desde el corredor de GitHub).
- **Manual:** ríos (informe diario del GORE Piura, revisado varias veces
  al día; valores por hora de PHISIS/SENAMHI, revisados cada 2 horas),
  volúmenes de las presas San Lorenzo y Tinajones (SENAMHI, 2 veces al
  día), dengue (Sala Situacional del CDC-MINSA, cada día laborable) y
  comunicado ENFEN (cada comunicado nuevo).
- **NOAA** aporta los reportes de aeropuertos (METAR). La web no tiene
  temperatura del mar.

## Actualización automática

- **Principal:** un cron externo llama cada 15 min a
  `POST https://api.github.com/repos/renzo1001/meteopiura/actions/workflows/update.yml/dispatches`
  con el cuerpo `{"ref":"main"}`. Lo gestiona Muse (Coco).
- **Respaldo:** el `schedule` de GitHub Actions (cron `7,22,37,52`, con
  guarda de 17 minutos: solo sincroniza si el dato tiene 17 min o más).
  El programador de GitHub no garantiza puntualidad; por eso el disparo
  externo es el principal.
- **Token:** fine-grained, solo este repositorio, permiso Actions: Read
  and write. Se guarda en el servicio de cron, nunca en el repo. Vence
  a principios de marzo de 2027 (90 días desde el 4 dic 2026): hay que
  renovarlo o el disparo externo fallará.
- **Plan gratuito, con límites:** Cloudflare Pages gratis permite 500
  builds al mes. La web lee `data/data.json` y el GIF del radar en tiempo
  de ejecución desde `raw.githubusercontent.com`, así los commits solo de
  datos llevan `[CF-Pages-Skip]` y no gastan builds. No añadas
  `[CF-Pages-Skip]` a un commit que cambie `index.html` o `css/styles.css`:
  la web quedaría congelada.

## Estructura

- `index.html` — toda la web: 7 pestañas y todo el JavaScript.
- `css/styles.css` — todo el CSS (incluida la capa visual `#skin`).
- `data/data.json` — lluvia, temperatura, METAR y pronóstico (automático).
- `data/peru_departamentos.geojson` — límites departamentales (mapa
  dengue; se descarga solo al abrir ese bloque, no en la carga inicial).
- `scripts/sync.py` — sincronizador cada 15 minutos (UDEP, Open-Meteo,
  METAR, radar; sin claves ni tokens).
- `.github/workflows/update.yml` — workflow "Actualizar datos MeteoPiura".
- `docs/instalacion.md` — instrucciones técnicas de instalación.

## Licencia

MIT — ver `LICENSE`. Copyright (c) 2026 Renzo García Farfán.

## Contacto

Renzo García Farfán · Instagram
[@renzo.phd](https://www.instagram.com/renzo.phd/) · LinkedIn
[Renzo García Farfán](https://www.linkedin.com/in/renzogarciafarfan/)

Diseñada y gestionada automáticamente por Muse AI y Claude: los datos se actualizan solos
cada 15 minutos.
