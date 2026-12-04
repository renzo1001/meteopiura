# MeteoPiura — Piura hoy: lluvia, ríos y pronóstico en un vistazo

Web de Piura, para consulta en el celular. **Sitio no oficial**: recoge
datos de fuentes oficiales, académicas y de terceros (UDEP, GORE Piura,
SENAMHI, NOAA, Open-Meteo, Ambiand, ENFEN) y los muestra con su crédito
y su enlace. No pertenece a SENAMHI, INDECI, UDEP, GORE Piura, NOAA ni
Ambiand, y no sustituye los avisos oficiales.

- **GitHub Pages:** `https://renzo1001.github.io/meteopiura/`
- **Cloudflare Pages:** `https://meteopiura.pages.dev`
- **Dominio propio (opcional, S/ 110 al año):** `meteopiura.pe`, comprado
  en Punto.pe y conectado a Cloudflare Pages.

## Qué se actualiza solo y qué es manual

- **Automático, cada 15 minutos:** lluvia y temperatura de las estaciones
  UDEP, pronóstico Open-Meteo (ECMWF y GFS), reportes METAR de aeropuertos
  (NOAA Aviation Weather Center) y radar de lluvia UDEP.
- **Manual:** ríos (informe diario del GORE Piura, revisado varias veces
  al día; valores por hora de PHISIS/SENAMHI, revisados cada 2 horas),
  volúmenes de las presas San Lorenzo y Tinajones (SENAMHI, 2 veces al
  día), dengue (Sala Situacional del CDC-MINSA, cada día laborable),
  pronóstico Ambiand (cada post nuevo en X) y comunicado ENFEN (cada
  comunicado nuevo).
- **NOAA** aporta los reportes de aeropuertos (METAR); **Ambiand** aporta
  pronóstico de lluvia en imagen. La web no tiene temperatura del mar.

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
  builds al mes. La web lee `data/data.json`, el GIF del radar,
  `data/rios.json` y `data/enso.json` en tiempo de ejecución desde
  `raw.githubusercontent.com`, así los commits solo de datos llevan
  `[CF-Pages-Skip]` y no gastan builds. No añadas `[CF-Pages-Skip]` a un
  commit que cambie `index.html`: la web quedaría congelada.

## Estructura

- `index.html` — toda la web (4 pestañas: Ahora, 5 días, El Niño, Más).
- `data/data.json` — lluvia, temperatura, METAR y pronóstico (automático).
- `data/rios.json` — caudales y niveles para el semáforo por zona
  (nombre, valor, hora ISO con -05:00, maxHoras, umbrales por estación).
- `data/enso.json` — último comunicado oficial ENFEN (editado a mano).
- `data/peru_departamentos.geojson` — límites departamentales (mapa dengue).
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
