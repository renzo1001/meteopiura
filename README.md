# MeteoPiura — Piura hoy: lluvia, ríos y pronóstico en un vistazo

Web de Piura, para consulta en el celular. Datos de la UDEP, GORE Piura,
NOAA (METAR), Open-Meteo (ECMWF y GFS) y Ambiand. Se actualiza sola cada 15 minutos,
aunque la computadora esté apagada.

- **Enlace gratis (GitHub Pages):** `https://renzo1001.github.io/meteopiura/`
- **Si se crea la organización `meteopiura` en GitHub:** `https://meteopiura.github.io/`
- **Dominio propio (opcional, S/ 110 al año):** `meteopiura.pe`, comprado en Punto.pe
  y conectado después a Cloudflare o a GitHub Pages.

## 1. Crear el repo

1. Entra a GitHub con tu usuario **renzo1001** (sesión ya iniciada).
2. Arriba a la derecha, **+ → New repository**.
3. **Repository name:** `meteopiura`
4. **Public** (tiene que ser público para que GitHub Pages gratis lo publique).
5. **No** marques "Add a README file" (ya viene uno en este paquete).
6. Pulsa **Create repository**.

## 2. Subir estos archivos

Opción A — desde la web de GitHub (la más fácil, sin instalar nada):

1. En el repo vacío, pulsa **"uploading an existing file"**.
2. Arrastra **todos** los archivos y carpetas de este paquete:
   `index.html`, `README.md`, `data/data.json`, `scripts/sync.py`,
   `.github/workflows/update.yml`.
   > Ojo: la carpeta `.github` es oculta; si el navegador no la sube,
   > créala a mano en GitHub: **Add file → Create new file** y escribe
   > `.github/workflows/update.yml`, pegando el contenido del archivo.
3. Pulsa **Commit changes**.

Opción B — desde la terminal (si tienes git):

```bash
cd meteopiura-deploy
git init
git add .
git commit -m "MeteoPiura: primera versión"
git branch -M main
git remote add origin https://github.com/renzo1001/meteopiura.git
git push -u origin main
```

## 3. Activar GitHub Pages

1. En el repo, **Settings → Pages** (en el menú de la izquierda).
2. **Build and deployment → Source:** elige **Deploy from a branch**.
3. **Branch:** `main` y carpeta **/ (root)**. Pulsa **Save**.
4. Espera 1–2 minutos. Arriba en la misma página aparecerá:
   **"Your site is live at https://renzo1001.github.io/meteopiura/"**.
5. Abre ese enlace en el celular y comprueba las 5 pestañas:
   Lluvia hoy, Temperatura hoy, Ríos hoy, Pronóstico, 📚 Fuentes y método.

## 4. Comprobar la actualización cada 15 minutos

1. En el repo, **Actions → "Actualizar datos MeteoPiura"**.
2. Pulsa **Run workflow → Run workflow** para una primera ejecución manual.
3. Cuando termine en verde, revisa que `data/data.json` tenga una hora
   reciente en `generated_at_peru`.
4. A partir de ahí corre solo cada 15 minutos (`*/15 * * * *`).
   Si una fuente falla, el sincronizador conserva el último dato bueno
   y marca "sin dato nuevo": nunca inventa un dato.

## 5. Si prefieres Cloudflare Pages (también gratis)

Cloudflare ya está conectado con GitHub y con la sesión iniciada, así que
es el mismo repo:

1. En Cloudflare, **Workers & Pages → Create → Pages → Connect to Git**.
2. Elige el repo **renzo1001/meteopiura**.
3. **Framework preset:** None. **Build command:** (vacío).
   **Build output directory:** `/` (la raíz, donde está `index.html`).
4. Pulsa **Save and Deploy**.
5. El enlace gratis será **`https://meteopiura.pages.dev`**.
   La actualización cada 15 minutos la sigue haciendo GitHub Actions,
   porque Cloudflare lee los datos del mismo repo.

> El dominio `meteopiura.pe` (S/ 110/año en Punto.pe) no se vende en
> Cloudflare: se compra en Punto.pe y luego se apunta a Cloudflare Pages
> o a GitHub Pages con los DNS que te dé el servicio elegido.

## Qué actualiza el sincronizador (`scripts/sync.py`)

- **UDEP `api/latest`:** temperatura, humedad, rocío, viento y lluvia actual.
- **UDEP `api/historical`:** lluvia 6 h / 24 h / 7 d / 30 d por estación
  (suma de bloques; verificado: Piura 7 d = 149,6 mm y 30 d = 199,4 mm).
- **Open-Meteo:** pronóstico ECMWF IFS + GFS, 5 días, para las 7 zonas (Piura por defecto en el desplegable).
- **METAR (NOAA):** Piura (SPUR), Tumbes (SPME), Talara (SPYL),
  Chiclayo (SPHI) y Trujillo (SPRU).
- **Ríos (GORE datosh):** informe diario, no tiene API estable.
  El sincronizador **no** inventa caudales: los ríos solo cambian cuando
  hay un informe nuevo verificado y se edita `index.html` / `data/data.json`.
- **Ambiand:** publica en imagen en X, sin API. Tampoco se inventa:
  la tabla de la web es la del post del 3 dic 2026, 22:43, y se actualiza
  a mano con cada post nuevo.

## Animación rápida del radar

La web busca `assets/radar-3h-rapido.gif` (la animación acelerada ~7×).
Ese archivo no va en este paquete porque pesa 1,25 MB y se generó en el
prototipo de Muse. Si no está, la página muestra automáticamente el GIF
original de la UDEP (`https://ecrmm.udep.edu.pe/Radar/src/lluvia_3h/3h.gif`)
y el enlace al pie sigue funcionando. Para añadirlo: crea la carpeta
`assets/` en el repo y sube ahí el archivo con ese nombre exacto.

## Contacto

Renzo García Farfán · Instagram [@renzo.phd](https://www.instagram.com/renzo.phd/) · LinkedIn [Renzo García Farfán](https://www.linkedin.com/in/renzogarciafarfan/)

Gestionado automáticamente por Muse AI: los datos se actualizan solos cada 15 minutos.

## Sin credenciales

Este paquete no incluye claves, tokens ni contraseñas. GitHub Actions usa
solo el permiso de escritura del propio repo para guardar `data/data.json`.
