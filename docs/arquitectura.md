# Arquitectura de MeteoPiura — revisión 8 dic 2026

Baseline vigente. Web 100 % estática, sin build ni frameworks, publicada en
Cloudflare Pages (plan gratuito, 500 builds/mes) con espejo en GitHub Pages.
Repositorio: `renzo1001/meteopiura`, rama `main`.

## 1. Mapa de archivos

| Archivo | Tamaño (8 dic 2026) | Rol |
|---|---|---|
| `index.html` | ~156 KB | Toda la web: HTML de las 7 pestañas + todo el JavaScript + datos incrustados (SNAPSHOT, ríos, dengue, LOC). |
| `css/styles.css` | ~21 KB | Todo el CSS, incluida la capa visual `#skin`. Extraído de `index.html` el 7 dic 2026. |
| `scripts/sync.py` | ~49 KB | Sincronizador cada 30 min (UDEP, Open-Meteo, METAR, radar). Sin claves ni tokens. |
| `data/data.json` | ~49 KB | Datos vivos (lluvia, temperatura, METAR, pronóstico). Se lee en tiempo de ejecución; no se empaqueta. |
| `data/peru_departamentos.geojson` | ~140 KB | Límites departamentales para el mapa de dengue. Carga diferida: solo al abrir ese bloque. |
| `.github/workflows/update.yml` | ~3 KB | Workflow «Actualizar datos MeteoPiura» (dispatch, schedule de respaldo, push de `sync.py`). |
| `README.md` | ~5 KB | Descripción pública, pestañas y actualización automática. |
| `docs/instalacion.md` | ~5 KB | Instrucciones técnicas de instalación. |

Eliminados el 7 dic 2026 (la página no los leía): `data/rios.json`, `data/enso.json`.

## 2. Estructura de la página (`index.html`)

- `<head>`: meta, título, `og:title`, enlace a `css/styles.css`.
- Cabecera: píldora de fecha/hora en vivo (`tickClock`, sin segundos,
  actualiza cada 30 s) + H1 + subtítulo
  «Tumbes, Piura y Lambayeque: lluvia, ríos y alertas hoy».
- `nav.tabs`: 7 pestañas — Lluvia, Temp., Ríos, Dengue, Pronóstico, Fuentes,
  Legal. Fija abajo en móvil (flex por ancho de contenido, iconos arriba del
  texto); píldoras arriba en escritorio (≥640 px).
- `<main>`: línea `syncStatus` («Actualizando datos…» / aviso sin conexión)
  y 7 secciones `view-*` (solo una visible; Lluvia por defecto).
- **Semáforo Ciudadano**: su contenedor `#trafficLight` vive DENTRO de la
  vista Lluvia (desde el 8 dic 2026; antes estaba sobre `<main>` y se veía en
  todas las pestañas). Se calcula al renderizar.
- Pie: contacto (Renzo García Farfán, Instagram `@renzo.phd`, LinkedIn,
  GitHub), fuentes (UDEP, SENAMHI, GORE Piura, NOAA, Open-Meteo, Windy,
  CDC-MINSA) y crédito breve.
- `<script>` único al final: `SNAPSHOT` → `DATA` (copia profunda) → `LOC` →
  ~85 funciones → lógica de carga al final.

## 3. Datos: qué vive dónde

- **SNAPSHOT (incrustado, foto del 3 dic 2026)**: `rain`, `temp`, `metar`,
  `dengue` (`t`/`t1`/`t2` + tabla de 25 departamentos + series semanales),
  `rivers` (24 entradas: Piura 5, Chira 10, Lambayeque 2, Tumbes 2, canales 5),
  `forecast`, `senamhi`, `senamhi_now`, `aliviadero`, `goreReportDate`,
  horas del radar. Es el respaldo: la página pinta desde aquí si `data.json`
  o `rivers.json` no llegan.
- **`data/data.json` (vivo)**: lluvia, temperatura, METAR, pronóstico
  (`forecast`/`forecasts`), `senamhi`, `senamhi_now`, `updated`. Sin datos de
  ríos ni de dengue. Sin hora de lectura por estación UDEP para el acumulado
  de 24 h: la hora que se muestra para la lluvia UDEP es la hora de
  actualización de `data.json`.
- **`data/rivers.json` (vivo, desde 9 dic 2026)**: ríos y reservorios
  (`rivers`, `riversUpdated`, `aliviadero`, `poechosDaily`,
  `sanLorenzoDaily`, `tinajonesDaily`, `poechosReleased`, `goreReportDate`).
  Lo actualizan los controles PHISIS (2 h), PECHP (4 h), GORE (9×/día) y
  reservorios (2×/día) con `[CF-Pages-Skip]`; la página lo lee en paralelo
  con `data.json` desde `raw.githubusercontent.com`, por lo que nunca choca
  con `sync.py` (30 min) ni con la VM SENAMHI (30 min). Una línea por entrada
  de río y una por serie, para que el diff sea mínimo.
- **Ríos (en `data/rivers.json`; SNAPSHOT solo como respaldo)**: cada entrada
  lleva `phisis` (valor y hora), `series` (24 h), `daily`, `lines` (umbrales
  amarillo/naranja/rojo), campos GORE (`value`, `prev`) y `pechp` (Chulucanas,
  Tambogrande, Sánchez Cerro). Los umbrales vigentes: Tambogrande 760/1.100/
  1.600 y Ñacara 647/830/1.100 (PHISIS, 7 dic 2026). El 9 dic 2026 se
  incorporaron 5 EHA (auditoría PHISIS 15:15 CET, commit a030bf8):
  La Ardilla (714,00 m³/s, umbrales 704/1.083/1.798), Ciruelo (183,60,
  600/800/1.000) y Pte. Internacional (85,47, sin umbrales) con `phisis` +
  `series` y el GORE diario como respaldo; Alamor (193,28, umbrales
  205/310/423, `scale: 600`) y Salitral (nivel 1,38 m, umbrales 3,50/4,00/
  4,50 m, forma Puchaca) como entradas nuevas. Sus entradas LOC y sus
  coordenadas en `data/rios_geo.json` las añadió Renzo el mismo día
  (commits b71ca2a y 0d235b0). Las frases de alerta por
  departamento ya no son texto fijo: `syncRiverAlertsSummary()` las genera en
  vivo desde `DATA.rivers`; los volúmenes grandes de las presas los escribe
  `updateReservoirBigs()` desde los arrays diarios, y las líneas de fecha
  GORE las sincroniza `syncGoreDateLines()` desde `goreReportDate`.
- **LOC (diccionario centralizado, 41 entradas a 9 dic 2026)**: distrito, provincia y río
  (cuando corresponde) de ríos, canales, presas, estaciones de lluvia,
  aeropuertos (SPUR/SPYL/SPME/SPHI) y estaciones diarias SENAMHI. Es
  aditivo: no toca los campos que editan los crons.
- **Dengue (manual)**: solo en SNAPSHOT; último reporte aplicado: 4 dic 2026.

## 4. Flujo de render y carga

1. Pintado instantáneo desde SNAPSHOT (`renderAll()` corre antes de
   cualquier descarga).
2. Descarga de `data.json` y de `data/rivers.json` en paralelo desde
   `raw.githubusercontent.com` (`cache: "no-store"`, `AbortController` de
   8 s cada una). Si llegan: se fusionan en `applyDataPayload()` (conserva el
   bloque SENAMHI más reciente; `rivers.json` aporta `rivers`, `aliviadero`,
   los diarios de presas y `goreReportDate`) y se vuelve a renderizar.
   `rivers.json` también se guarda en caché local (`meteopiura_rivers_v1`).
   Si fallan o vencen: aviso visible «Sin conexión: mostrando la foto
   guardada del [fecha]».
3. Al abrir la página se intenta además el dato en vivo de la UDEP
   (`api/latest`); si llega, re-renderiza Temperatura y Pronóstico.
4. `renderNow()`: lluvia en vivo por SENAMHI (estación a <10 km); si el
   SENAMHI no tiene estación cercana pero la UDEP sí tiene pluviómetro en
   vivo en ese punto (Negritos, Chávez, Huancabamba, Bayóvar), muestra el
   dato UDEP en lugar de «Sin estación cercana».
5. `setGlobalDept()` sincroniza los 4 selectores de departamento (cada
   pestaña usa sus propios códigos: nombres en lluvia/temperatura,
   `piura/lamb/tumb` en ríos, claves de zona en pronóstico), re-renderiza el
   semáforo, la comparativa de dengue y los textos de compartir.
6. El GeoJSON del mapa de dengue solo se descarga al abrir ese bloque
   (primera apertura), nunca en la carga inicial.

## 5. Semáforo Ciudadano (reglas vigentes, 7–8 dic 2026)

- Nivel del departamento = máximo entre ríos con umbral y lluvia diaria.
- 🔴 Alerta alta SOLO si un río supera su umbral rojo oficial
  (PHISIS/SENAMHI/COER). La lluvia es orientativa y está topada en 🟠
  (intensa >60 mm) o 🟡 (fuerte 30–60 mm); menos de 30 mm es 🟢.
- Titular, frase y 2 acciones se generan según la causa real (río rojo →
  riberas/evacuación; río naranja → vigilancia ribereña y mochila; solo
  lluvia → techos/canaletas/aniegos; mixta → un consejo por fenómeno; todo
  normal → mensaje breve + consejos de temporada). Sin frases ambiguas con
  «o». La nota del retraso 6–7 h de PHISIS y el corte diario del GORE vive
  solo dentro del desplegable ⓘ.
- Lista «Estaciones con alerta activa»: estaciones en Rojo/Naranja/Amarillo
  ordenadas por gravedad (top 5 + `<details>` con el resto); si no hay
  ninguna, una línea de normalidad. Cada línea: color + tipo + nombre +
  (Distrito, Provincia · Río) + valor exacto + fecha/hora real + fuente.
- Las presas (Poechos, San Lorenzo, Tinajones) NO alimentan el semáforo.
- Los badges de las tarjetas de río usan la misma función de nivel, con sus
  4 niveles por umbral; el tope naranja aplica solo a la lluvia en el
  semáforo general.

## 6. Automatizaciones: quién actualiza qué

| Origen | Frecuencia | Qué toca | Publica |
|---|---|---|---|
| Dispatch externo (Coco) → workflow | cada 30 min | `data/data.json` (vía `sync.py`) | `[CF-Pages-Skip]` |
| Schedule GitHub (respaldo) | `7,22,37,52 * * * *`, guarda 17 min | `data/data.json` | `[CF-Pages-Skip]` |
| Push de `scripts/sync.py` | al cambiar el script | dispara el workflow | — |
| SENAMHI desde la computadora de Coco | cada 30 min | `data/data.json` (bloque diario e intensidades; el corredor de GitHub no llega a esos endpoints) | `[CF-Pages-Skip]` |
| PHISIS (navegador en la nube) | cada 2 h | `data/rivers.json`: `phisis` (valor/hora) + `series` 24 h | `[CF-Pages-Skip]` |
| PECHP / COER (navegador en la nube) | cada 4 h | `data/rivers.json`: `pechp` (valor/hora/tendencia/nivel) + `pechp.series` de Chulucanas | `[CF-Pages-Skip]` |
| GORE Piura (navegador en la nube) | varias veces al día | `data/rivers.json`: valores GORE, `prev`, `aliviadero`, `goreReportDate`, `poechosDaily`, `poechosReleased` | `[CF-Pages-Skip]` |
| Presas San Lorenzo/Tinajones | 2 veces al día | `data/rivers.json`: `sanLorenzoDaily` / `tinajonesDaily` (SENAMHI) | `[CF-Pages-Skip]` |
| Dengue (manual) | cada día laborable | `index.html`: SNAPSHOT `dengue` | sin skip |
| Radar UDEP (GIF/PNG) | con cada sync | `assets/` (imagen) | `[CF-Pages-Skip]` |
| Estadísticas | 06:00 y 15:00 Perú | solo informe (Cloudflare Web Analytics) | — |

Concurrencia del workflow: grupo `meteopiura-sync`, `cancel-in-progress:
false`. El guardado de `data.json` hace `pull --rebase` antes del push.

## 7. Decisiones de la nueva estructura (7–8 dic 2026)

1. CSS extraído a `css/styles.css`; el JavaScript NO se divide (página de un
   solo archivo, despliegue simple). Desde el 9 dic 2026 los crons ya no
   editan `index.html`: los datos de ríos y reservorios viven en
   `data/rivers.json` y la página los lee en paralelo (ver §3).
2. Semáforo solo en la vista Lluvia, compacto (antes global).
3. Etiqueta de la pestaña: «Pronóstico» (antes «5 días»). En móvil la barra
   es flex por ancho de contenido, no rejilla de 7 columnas iguales; a
   ≤359 px la fuente baja a 0,57 rem.
4. Pronóstico: la tabla «¿Quién acertó más?» ya no va en `<details>`, se ve
   directa, en 2 columnas en móvil; la fila ganadora (ECMWF, ventana
   4 nov–3 dic 2026) va en dorado (`winner-row` / `winner-tag` /
   `winner-hl`). El resaltado es HTML estático: al rodar la ventana hay que
   re-etiquetar la fila ganadora a mano.
5. `renderNow()` con respaldo UDEP en vivo (ver §4.4).
6. `LOC` ampliado a aeropuertos y estaciones diarias SENAMHI.
7. Escala diaria orientativa de lluvia (0 / 0,1–5 / 5–15 / 15–30 / 30–60 /
   >60 mm) solo para el total diario; 7 y 30 días neutros.

## 8. Reglas que no se rompen

- No dividir el JavaScript fuera de `index.html`; no mover las estructuras
  de datos (`SNAPSHOT`, ríos, dengue, `LOC`).
- No alterar marcas ni textos que leen los 13 crons de ríos y reservorios:
  nombres de estación, `id`, campos `phisis`/`series`/`daily`/`lines` en
  `data/rivers.json`, estructura `dengue` del SNAPSHOT. Los cambios en esas
  zonas son aditivos.
- Conservar todos los `id` que actualizan los scripts.
- `[CF-Pages-Skip]` SOLO en commits automáticos de `data/` o `assets/`.
  Nunca en un commit que cambie `index.html` o `css/styles.css`: la web
  quedaría congelada en la versión anterior.
- Antes de editar o publicar, descargar la versión del repo y compararla
  con la local: otros chats y las revisiones automáticas también modifican
  el repo. Si el remoto cambió mientras se edita, re-descargar y re-aplicar
  en vez de sobrescribir a ciegas.
- Todo el trabajo de navegador, en el navegador en la nube; nunca en el
  del usuario.

## 9. Hallazgos de esta revisión (8 dic 2026, 01:20 CET)

1. **README desactualizado en 3 puntos**: la pestaña 5 figura como
   «5 días» (ahora «Pronóstico»); el semáforo se describe como «al inicio
   de la página» (ahora solo está en Lluvia); la lluvia en vivo no menciona
   el respaldo UDEP. Arreglo documental, sin riesgo.
2. **Texto `alert-dept` desfasado**: sigue citando Simón Rodríguez
   956,59 m³/s a las 15:00 mientras la tarjeta muestra 736,29 a las 17:00.
   El cron solo reescribe esa frase cuando cambia el nivel. Decisión
   pendiente: cambiar la regla del cron o aceptarlo.
3. **Dengue sin actualizar desde el 4 dic** (4 días; el reporte del lun 7
   aún no está aplicado). Es operación de datos, no arquitectura.
4. **SNAPSHOT del 3 dic**: el respaldo envejece; el aviso sin conexión lo
   mitiga, pero conviene refrescarlo de vez en cuando con los datos vivos.
5. **Ubicaciones sin verificar del todo**: Check 29+900 no tiene distrito
   verificable (se muestra solo «Canal Derivación»); Paraje Grande tiene
   conflicto de fuentes (JICA/ANA: Montero, Ayabaca · Río Quiroz; SIAT
   2013: Paimas; el texto del sitio dice «zona de Lancones»). Pendiente de
   confirmación de Renzo.
6. **Verificación visual a 360/320 px sigue pendiente** (el navegador en la
   nube no baja de 1920 px y el Chromium headless de la VM no arranca).
   El punto crítico es la barra con «Pronóstico» a 360 px.

## 10. Cómo verificar un cambio

- `node --check` sobre el `<script>` inline extraído antes de publicar.
- Arnés Node con DOM mínimo: 43 comprobaciones offline (SNAPSHOT) + pruebas
  en vivo con `data.json` (semáforo naranja con datos actuales, río en rojo
  → rojo, todo normal → verde, sin duplicaciones).
- Tras el push: comprobar por HTTP que `meteopiura.pages.dev` sirve el
  nuevo tamaño/hash (la caché del edge tarda ~25–60 s) y los marcadores
  nuevos; luego verificación visual en el navegador en la nube (escritorio)
  y en el teléfono real (360/320 px).
