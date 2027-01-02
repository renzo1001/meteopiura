#!/usr/bin/env python3
"""
MeteoPiura — sincronizador cada 15 minutos.
Solo usa la biblioteca estándar de Python, sin claves ni tokens,
salvo Pillow (opcional, solo para regenerar la animación rápida del radar).
Descarga:
  - UDEP api/latest (temperatura, humedad, rocío, viento, lluvia actual)
  - UDEP api/historical?id=<estación>&type=Rain&preset=24h|7d|30d (lluvia acumulada)
  - Open-Meteo pronóstico ECMWF IFS + GFS para Piura (-5,19, -80,63)
  - METAR aviationweather.gov (SPUR, SPME, SPYL, SPHI)
Escribe data/data.json con fecha/hora en Perú y fuente por dato.
Si una fuente falla, conserva el último dato bueno y marca
"sin dato nuevo" con su hora. Nunca inventa un dato.
Uso:  python3 scripts/sync.py   (se ejecuta desde la raíz del repo)
"""
import json
import os
import shutil
import ssl
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone, timedelta

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_PATH = os.path.join(ROOT, "data", "data.json")
LIMA = timezone(timedelta(hours=-5))  # Perú: UTC-5, sin horario de verano

STATIONS = {
    "piura":       {"name": "UDEP Piura",   "loc": "Piura, Piura"},
    "chavez":      {"name": "Chávez",       "loc": "Chulucanas, Morropón"},
    "paita":       {"name": "Paita",        "loc": "Paita, Paita"},
    "morropon":    {"name": "Morropón",     "loc": "Morropón, Morropón"},
    "negritos":    {"name": "Negritos",     "loc": "La Brea, Talara"},
    "huancabamba": {"name": "Huancabamba",  "loc": "Huancabamba, Huancabamba"},
    "bayovar":     {"name": "Bayóvar",      "loc": "Sechura, Sechura"},
}
# La API de la UDEP devuelve las estaciones con estas claves.
UDEP_KEYS = ["piura", "chavez", "paita", "morropon", "negritos", "huancabamba", "bayovar"]
# Zonas del pronóstico Open-Meteo, en el orden fijo de Renzo.
# Piura y Chávez con coordenada exacta; las demás, punto de la ciudad (aprox.).
FORECAST_ZONES = {
    "piura":       (-5.19, -80.63),
    "miraflores":  (-5.1753, -80.6165),
    "chavez":      (-5.137359, -80.305831),
    "paita":       (-5.01, -80.97),
    "morropon":    (-5.25, -80.00),
    "negritos":    (-4.654428, -81.3056025),
    "huancabamba": (-5.4220777, -79.5174150),
    "bayovar":     (-5.8211101, -81.0382015),
    "sullana":     (-4.8900643, -80.6873604),
    "talara":      (-4.5796872, -81.2711938),
    "sechura":     (-5.5575353, -80.8223327),
    "tumbes":      (-3.5707875, -80.4596454),
    "chiclayo":    (-6.7716146, -79.8387175),
}
# Nombre y departamento de cada punto clave, para la lluvia de ahora.
NOW_ZONES = {
    "piura":       ("Piura", "Piura"),
    "miraflores":  ("Miraflores", "Piura"),
    "chavez":      ("Chulucanas", "Piura"),
    "paita":       ("Paita", "Piura"),
    "morropon":    ("Morropón", "Piura"),
    "negritos":    ("Negritos", "Piura"),
    "huancabamba": ("Huancabamba", "Piura"),
    "bayovar":     ("Bayóvar", "Piura"),
    "sullana":     ("Sullana", "Piura"),
    "talara":      ("Talara", "Piura"),
    "sechura":     ("Sechura", "Piura"),
    "tumbes":      ("Tumbes", "Tumbes"),
    "chiclayo":    ("Chiclayo", "Lambayeque"),
}
# Estaciones automáticas SENAMHI agregadas solo a «Lluvia ahora»
# (Renzo, 28 dic 2026): reportan durante el día y no estaban en la web.
# Coordenadas de la ficha SENAMHI (auditoría 20 dic 2026). No entran al
# pronóstico: solo a la lluvia de ahora y al registro de intensidad.
NOW_EXTRA_ZONES = {
    "laestancia":  ((-5.9475, -79.828889), ("La Estancia", "Lambayeque")),
    "motupe":      ((-6.147222, -79.693056), ("Motupe", "Lambayeque")),
    "vistaflorida": ((-6.724444, -79.781389), ("Vista Florida", "Lambayeque")),
    "huasimo":     ((-3.99815, -80.503914), ("Huasimo", "Tumbes")),
}
# Distancia máxima (km) para aceptar la estación automática más cercana
# como dato local: más lejos, se dice "sin estación cercana" y no se
# muestra su valor (Paita y Talara caen en El Chira, a 49–67 km).
SENAMHI_NOW_MAX_KM = 10
METAR_IDS = ["SPUR", "SPME", "SPYL", "SPHI"]
METAR_CITY = {"SPUR": "Piura", "SPME": "Tumbes", "SPYL": "Talara", "SPHI": "Chiclayo"}
# SENAMHI — API pública del Observatorio, sin clave.
# Lluvia diaria acumulada (el "date" es el día 07:00–07:00) de todas las
# estaciones que reportaron. Verificado el 5 dic 2026: los valores coinciden
# exactos con la infografía diaria del SENAMHI.
SENAMHI_API = "https://servicios.senamhi.gob.pe/api"
SENAMHI_DEPTS = ["PIURA", "TUMBES", "LAMBAYEQUE"]
# La API diaria (/meteorology/*) dejó de responder desde el corredor de
# GitHub el 5 dic 2026 por la noche, aunque desde fuera del corredor
# responde en <1 s y /station/current-weather sigue funcionando desde el
# corredor. Se prueba con un User-Agent de navegador por si el bloqueo es
# por cabecera, y se guarda el último error para que el status diga el
# motivo real (timeout, HTTP 403, conexión rechazada...).
SENAMHI_UA = ("Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
              "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36")
SENAMHI_LAST_ERR = ""


def _note_senamhi_err(e):
    """Guarda el último error de la API diaria del SENAMHI en forma corta.
    Antes los except lo tragaban y no se sabía si era un bloqueo o un
    cuelgue de red."""
    global SENAMHI_LAST_ERR
    if isinstance(e, urllib.error.HTTPError):
        SENAMHI_LAST_ERR = f"HTTP {e.code}"
        return
    reason = getattr(e, "reason", e)
    txt = str(reason) or type(reason).__name__
    SENAMHI_LAST_ERR = "timeout" if "timed out" in txt.lower() else txt[:70]


def now_lima():
    return datetime.now(LIMA)


def fmt_time(dt):
    return dt.strftime("%H:%M")


class _DelegatedToVM(Exception):
    pass


def _ssl_ctx():
    """Contexto TLS compatible con OpenSSL 3 para servidores que cierran
    sin close_notify (como ecrmm.udep.edu.pe en Python 3.12 / Ubuntu 24.04)."""
    ctx = ssl.create_default_context()
    ctx.options |= getattr(ssl, "OP_IGNORE_UNEXPECTED_EOF", 0x80)
    return ctx


def fetch_json(url, timeout=30, user_agent=None):
    req = urllib.request.Request(url, headers={"User-Agent": user_agent or "MeteoPiura-sync/1.0"})
    with urllib.request.urlopen(req, timeout=timeout, context=_ssl_ctx()) as resp:
        return json.loads(resp.read().decode("utf-8"))


def publish_to_media_branch(rel_path, src_file, commit_msg):
    """Publica un binario rotativo (ej. assets/radar-3h-rapido.mp4) en la rama
    huérfana `media` (siempre 1 solo commit, force-push) para que nunca infle
    el historial de `main` ni acumule gigabytes en `.git`. Conserva cualquier
    otro archivo ya presente en `media` (ej. GOES-19 cuando la VM migre allí)."""
    remote_url = subprocess.check_output(
        ["git", "remote", "get-url", "origin"], cwd=ROOT, text=True
    ).strip()
    auth_cfg = subprocess.run(
        ["git", "config", "--get", "http.https://github.com/.extraheader"],
        cwd=ROOT, capture_output=True, text=True,
    )
    extra_hdr = auth_cfg.stdout.strip() if auth_cfg.returncode == 0 else ""
    git_auth = ["-c", f"http.https://github.com/.extraheader={extra_hdr}"] if extra_hdr else []
    tmp = tempfile.mkdtemp(prefix="mp_media_")
    try:
        work = os.path.join(tmp, "repo")
        cl = subprocess.run(
            ["git", *git_auth, "clone", "--depth", "1", "--branch", "media", remote_url, work],
            capture_output=True, text=True, timeout=60,
        )
        if cl.returncode != 0:
            os.makedirs(work, exist_ok=True)
            subprocess.run(["git", "init", "-q"], cwd=work, check=True, timeout=30)
            subprocess.run(["git", "remote", "add", "origin", remote_url], cwd=work, check=True, timeout=30)
        dest = os.path.join(work, rel_path)
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        shutil.copyfile(src_file, dest)
        subprocess.run(["git", "checkout", "--orphan", "media-fresh"], cwd=work, check=True, timeout=30)
        subprocess.run(["git", "add", "-A"], cwd=work, check=True, timeout=30)
        subprocess.run(
            ["git", "-c", "user.name=MeteoPiura bot", "-c", "user.email=bot@meteopiura.local",
             "commit", "-q", "-m", commit_msg],
            cwd=work, check=True, timeout=30,
        )
        subprocess.run(["git", "branch", "-M", "media-fresh", "media"], cwd=work, check=True, timeout=30)
        subprocess.run(
            ["git", *git_auth, "push", "--force", "origin", "media:media"],
            cwd=work, check=True, timeout=120,
        )
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def load_previous():
    try:
        with open(DATA_PATH, encoding="utf-8") as f:
            return json.load(f)
    except (FileNotFoundError, json.JSONDecodeError):
        return None


def sum_rain_history(station, preset):
    """Suma los bloques 'avg' del histórico UDEP.
    Verificado: para Piura, preset 7d suma 149,6 mm y 30d suma 199,4 mm
    (foto del 3 dic 2026). Cada bloque 'avg' es la lluvia en mm de ese bloque."""
    url = ("https://ecrmm.udep.edu.pe/api/historical"
           f"?id={station}&type=Rain&preset={preset}")
    data = fetch_json(url)
    total = 0.0
    count = 0
    for sensor in data.get("sensors", []):
        for point in sensor.get("data", []):
            avg = point.get("avg")
            if avg is not None:
                total += float(avg)
                count += 1
    if count == 0:
        raise ValueError(f"sin bloques de lluvia para {station} preset {preset}")
    return round(total, 1)


def rain_6h(station, now_ms):
    """Suma los bloques de 10 min de las últimas 6 horas (preset 24h).
    Si la estación tiene datos en las últimas 24 h pero lleva >6 h sin
    transmitir (p. ej. Bayóvar atrasada), devuelve None en vez de fallar
    para no descartar sus acumulados de 24 h / 7 d / 30 d."""
    url = ("https://ecrmm.udep.edu.pe/api/historical"
           f"?id={station}&type=Rain&preset=24h")
    data = fetch_json(url)
    cutoff = now_ms - 6 * 3600 * 1000
    total = 0.0
    seen = 0
    any_24h = 0
    for sensor in data.get("sensors", []):
        for point in sensor.get("data", []):
            ts = point.get("hour_ts")
            avg = point.get("avg")
            if avg is not None:
                any_24h += 1
                if ts is not None and ts >= cutoff:
                    total += float(avg)
                    seen += 1
    if any_24h == 0:
        raise ValueError(f"sin bloques de lluvia para {station}")
    if seen == 0:
        return None
    return round(total, 1)


def metar_emoji(m):
    """Emoji según fenómeno (wx) y cobertura de nubes, sin mostrar el código crudo."""
    wx = (m.get("wxString") or "") + " " + " ".join(
        (c.get("cover") or "") for c in m.get("clouds", []))
    if "TS" in wx or "Thunder" in wx:
        return "⛈️", "Tormenta"
    if "RA" in wx:
        return "🌧️", "Lluvia"
    if "DZ" in wx or "Drizzle" in wx:
        return "🌦️", "Garúa"
    if "BR" in wx or "FG" in wx or "Mist" in wx:
        return "🌫️", "Neblina"
    cover = m.get("cover") or ""
    if cover in ("FEW", "SKC", "CLR"):
        return "☀️", "Soleado"
    if cover in ("SCT",):
        return "🌤️", "Parcialmente nublado"
    return "☁️", "Nublado"


def read_repo_data_json():
    """Lee el data.json actual de origin/main (solo en GitHub Actions).
    Devuelve el dict parseado o None si no se puede leer (sin git, sin
    red, JSON roto): en ese caso main() sigue con el cálculo local."""
    if os.environ.get("GITHUB_ACTIONS") != "true":
        return None
    try:
        import subprocess
        subprocess.run(["git", "fetch", "origin", "main"], cwd=ROOT,
                       check=True, timeout=120, capture_output=True)
        raw = subprocess.run(["git", "show", "origin/main:data/data.json"],
                             cwd=ROOT, check=True, timeout=60,
                             capture_output=True, text=True)
        data = json.loads(raw.stdout)
        return data if isinstance(data, dict) else None
    except Exception:
        return None



def senamhi_station_id(dept, name):
    """Identidad estable de una estación SENAMHI: "Departamento|Nombre".

    La clave que la API asigna a una estación no es estable: varias
    estaciones tienen dos sensores/claves y la clave que gana la
    desduplicación diaria alterna entre días (comprobado el 11 dic 2026:
    Chulucanas 105070/472F6540, Rica Playa 103036/472F264A, Sapillica
    472FF022/104019, Hacienda Bigote y otras con clave "...-2"). Cuando
    el historial diario se indexaba por clave, quedaba partido entre las
    dos claves y la ventana de 7 días nunca se completaba: 22 de 57
    estaciones salían con d7 nulo. El nombre dentro del departamento sí
    es estable (sin homónimos entre Piura, Tumbes y Lambayeque en la
    auditoría del 11 dic 2026), así que el historial se indexa por esta
    identidad y las claves solo sirven para pedir la serie a la API."""
    name = (name or "").strip().replace("?", "Ñ").title()
    dept = (dept or "").strip().replace("?", "Ñ").title()
    return f"{dept}|{name}" if dept and name else ""


# Claves históricas/alternas conocidas -> identidad de estación, para
# migrar el historial guardado antes del 11 dic 2026 (indexado por clave)
# y para reconocer la segunda clave de una estación aunque hoy no gane la
# desduplicación. Levantado de las observaciones diarias de la API
# (25 nov–9 dic 2026, tres departamentos). "" = basura (NN), se descarta.
# Las claves no listadas y no presentes en el bloque actual (p. ej.
# 105015 y 105106, estaciones que dejaron de reportar antes del 25 nov)
# se conservan inertes en el historial: no alimentan ningún total y, si
# la estación vuelve a reportar, su clave la identifica y se fusionan.
SENAMHI_LEGACY_KEY_IDS = {
    "104019": "Piura|Sapillica",
    "105016": "Piura|Chalaco",
    "105064": "Piura|Huarmaca",
    "105076": "Lambayeque|Pasabar",
    "105096": "Piura|Salala",
    "105105": "Piura|Chusis",
    "106047": "Lambayeque|Jayanca",
    "106060": "Lambayeque|Cueva Blanca",
    "472F264A": "Tumbes|Rica Playa",
    "472F353C": "Tumbes|Matapalo",
    "472F50DA": "Lambayeque|El Virrey",
    "472F6540": "Piura|Chulucanas",
    "P-3.9391_-80.6506_CA-AVERAL-2": "Tumbes|Cañaveral",
    "P-4.4775_-80.3979_ALAMOR-2": "Piura|Alamor",
    "P-4.6429_-80.5472_LANCONES-2": "Piura|Lancones",
    "P-5.0795_-80.0162_SAN-PEDRO": "Piura|San Pedro",
    "P-5.0795_-80.0162_SAN-PEDRO-2": "Piura|San Pedro",
    "P-5.1947_-79.9711_MORROPON-2": "Piura|Morropon",
    "P-5.2468_-79.4540_HUANCABAMBA-2": "Piura|Huancabamba",
    "P-5.3209_-79.7857_HACIENDA-BIGOTE-2": "Piura|Hacienda Bigote",
    "P-5.3398_-79.8579_MALACASI-2": "Piura|Malacasi",
    "P-6.6549_-79.4279_TINAJONES-2": "Lambayeque|Tinajones",
    "SPM00001": "",
    "SPM00002": "",
}


def migrate_senamhi_history(hist, stations=None):
    """Devuelve el historial diario ({fecha: {identidad: mm}}) con las
    claves viejas convertidas a identidad de estación
    (senamhi_station_id). Idempotente: las entradas ya migradas pasan
    tal cual. La clave de cada estación del bloque actual identifica su
    identidad; SENAMHI_LEGACY_KEY_IDS cubre las claves alternas y las de
    estaciones que hoy no reportan. Si dos claves de la misma estación
    traen el mismo día, se queda el mayor valor, el mismo criterio que
    la desduplicación diaria. Claves desconocidas: se conservan inertes
    (no alimentan totales); basura conocida (NN): se descarta."""
    if not hist:
        return {}
    key_to_id = dict(SENAMHI_LEGACY_KEY_IDS)
    for s in stations or []:
        if s.get("key"):
            sid = senamhi_station_id(s.get("dept"), s.get("name"))
            if sid:
                key_to_id[s["key"]] = sid
    out = {}
    for day, by_key in hist.items():
        for key, mm in (by_key or {}).items():
            if "|" in str(key):
                sid = key
            elif key in key_to_id:
                sid = key_to_id[key]
                if not sid:
                    continue
            else:
                sid = key
            try:
                val = float(mm)
            except (TypeError, ValueError):
                continue
            cur = out.setdefault(day, {}).get(sid)
            if cur is None or val > cur:
                out[day][sid] = val
    return out

def newest_senamhi_block(local_sen, local_hist, local_status, repo_data):
    """Devuelve (senamhi, senamhi_history, status_senamhi) con el bloque
    SENAMHI más reciente por date_iso entre el cálculo local y el
    data.json actual del repo. Si el del repo no es más reciente, se
    devuelven los locales sin tocar. Nunca inventa datos: si el repo no
    trae bloque o historial, se conserva el local."""
    repo_sen = (repo_data or {}).get("senamhi") or {}
    repo_day = repo_sen.get("date_iso") or ""
    local_day = (local_sen or {}).get("date_iso") or ""
    if repo_day > local_day:
        repo_status = ((repo_data or {}).get("status") or {}).get("senamhi")
        return (repo_sen,
                migrate_senamhi_history(
                    (repo_data or {}).get("senamhi_history") or {},
                    repo_sen.get("stations")),
                repo_status or local_status)
    return (local_sen,
            migrate_senamhi_history(local_hist,
                                    (local_sen or {}).get("stations")),
            local_status)


def parse_senamhi_now_when(point):
    """(año, mes, día, hora, minuto) de un punto de ahora, como tupla
    comparable. La fecha viene como "6 dic 2026" (mes abreviado en
    español) y la hora como "HH:MM". Sin fecha/hora válida, devuelve la
    tupla mínima para que el punto del otro lado gane."""
    try:
        dnum, mon, yy = str((point or {}).get("date", "")).split()
        mon = mon.strip().lower()[:3]
        if mon == "set":
            mon = "sep"
        month = MESES_ES.index(mon) + 1
        hh, mm = (int(x) for x in str((point or {}).get("time", "")).split(":"))
        return (int(yy), month, int(dnum), hh, mm)
    except (ValueError, IndexError, AttributeError):
        return (0, 0, 0, 0, 0)


def newest_senamhi_now(local_now, repo_now):
    """Fusiona los puntos de ahora (mm/h) del cálculo local y del
    data.json actual del repo, quedándose por zona con el punto más
    reciente por (fecha, hora). Devuelve (senamhi_now, status, adopted):
    el dict fusionado con sus puntos en el orden fijo de FORECAST_ZONES,
    el status "ok (N de M puntos con estación cercana)" del conjunto
    fusionado, y adopted=True si algún punto del repo es más reciente que
    el local (o el local no lo tenía). Si no hay puntos en ningún lado,
    devuelve (None, None, False): main() conserva entonces lo local."""
    merged = {}
    adopted = False
    for src, is_repo in ((local_now, False), (repo_now, True)):
        for p in (src or {}).get("points", []) or []:
            zone = (p or {}).get("zone")
            if not zone:
                continue
            cur = merged.get(zone)
            if cur is None:
                merged[zone] = p
                if is_repo:
                    adopted = True
            elif parse_senamhi_now_when(p) > parse_senamhi_now_when(cur):
                merged[zone] = p
                if is_repo:
                    adopted = True
    if not merged:
        return None, None, False
    order = {z: i for i, z in enumerate(FORECAST_ZONES)}
    points = sorted(merged.values(),
                    key=lambda p: order.get(p["zone"], len(order)))
    n_near = sum(1 for p in points if p.get("near"))
    status = f"ok ({n_near} de {len(points)} puntos con estación cercana)"
    source = ((local_now or {}).get("source")
              or (repo_now or {}).get("source")
              or "SENAMHI — API Observatorio, clima actual")
    return {"source": source, "points": points}, status, adopted


def fetch_senamhi_rain(prev_hist=None, prev_day_iso=None):
    """Lluvia diaria acumulada del SENAMHI (API Observatorio).
    Devuelve {"date", "date_iso", "period", "source", "api": True,
    "stations": [{name, dept, loc, mm, key, d7}], "history": {...}} con
    todas las estaciones de Piura, Tumbes y Lambayeque que reportaron
    el último día publicado. Desduplicado por nombre dentro de cada
    departamento: si una estación tiene dos sensores, se queda el mayor
    valor (coincide con la infografía del SENAMHI en los casos
    comprobados: Huancabamba, Alamor).
    Cada estación lleva además "d7", el total de los últimos 7 días
    (07:00–07:00) terminando en el día publicado, o None si falta algún
    día de la ventana: no se suma un total parcial. d7 sale primero del
    historial acumulado (prev_hist) y solo si no lo cubre se pide la
    serie diaria. "history" trae los puntos diarios de la serie de cada
    estación ({fecha: {clave: mm}}) para que main() los acumule: la
    serie del SENAMHI solo guarda 15 días, así que el total de 30 días
    (d30) no sale de la API, sale del historial acumulado en data.json
    cuando llevemos 30 días guardando."""
    # El día publicado se determina por /dates, pero ese endpoint dejó
    # de responder desde el corredor de GitHub el 5 dic 2026 por la
    # noche (runs 198, 203, 204 y siguientes: /dates y la sonda con
    # /observations fallaban y el bloque quedaba congelado en el 4 dic,
    # aunque la API responde bien desde fuera del corredor). Si /dates
    # no responde, se prueba directamente con los días candidatos en
    # /observations (el día siguiente al último publicado y ayer, hora
    # Perú): el primer día que devuelva estaciones es el publicado.
    # Así el bloque no depende de un solo endpoint lento.
    day_iso = None
    for _attempt in range(2):
        try:
            dates = fetch_json(
                f"{SENAMHI_API}/meteorology/observations/dates?variable=PREC",
                timeout=60, user_agent=SENAMHI_UA)
            days = dates.get("data") or []
            if days and days[0].get("date"):
                day_iso = days[0]["date"]
            break
        except Exception as e:
            _note_senamhi_err(e)
            continue
    if day_iso is None:
        today = now_lima().date()
        cands = []
        if prev_day_iso:
            y, m, d = (int(x) for x in prev_day_iso.split("-"))
            nxt = (datetime(y, m, d) + timedelta(days=1)).strftime("%Y-%m-%d")
            cands.append(nxt)
        cands.append((today - timedelta(days=1)).strftime("%Y-%m-%d"))
        if not prev_day_iso:
            cands.append(today.strftime("%Y-%m-%d"))
        seen = set()
        cands = [c for c in cands if not (c in seen or seen.add(c))]
        day_iso = _probe_day(cands)
    if day_iso is None:
        raise ValueError("la API del SENAMHI no devolvió fechas de lluvia "
                         f"(/dates y /observations sin respuesta; último error: {SENAMHI_LAST_ERR or '?'})")
    y, m, d = (int(x) for x in day_iso.split("-"))
    date_es = f"{d} {MESES_ES[m - 1]} {y}"
    stations = []
    keys_by_id = {}
    for dept in SENAMHI_DEPTS:
        # La API devuelve en cada llamada un subconjunto distinto de
        # estaciones del mismo día (comprobado el 5 dic 2026: 35 y 42
        # estaciones en llamadas seguidas a Piura, con Miraflores presente
        # en unas y ausente en otras). Se hacen 5 intentos por departamento
        # y se acumula la unión, para no publicar una cobertura parcial por
        # azar en una sola llamada.
        best = {}
        for _attempt in range(5):
            try:
                obs = fetch_json(
                    f"{SENAMHI_API}/meteorology/observations"
                    f"?variable=PREC&date={day_iso}&department={dept}", timeout=60,
                    user_agent=SENAMHI_UA)
            except Exception as e:
                _note_senamhi_err(e)
                continue
            data = obs.get("data") or {}
            rows = data if isinstance(data, list) else data.get("stations") or []
            for s in rows:
                # La API sirve algunos nombres con "?" en lugar de "Ñ"
                # (Cañaveral, Saña): es un dato roto del propio SENAMHI,
                # no un fallo de decodificación. La "?" no pertenece a
                # ningún nombre geográfico peruano, así que se restaura Ñ.
                name = (s.get("name") or "").strip().replace("?", "Ñ")
                val = s.get("value")
                if not name or val is None or name.upper() in ("NN", "N/N", "S/N", "SIN NOMBRE"):
                    continue
                try:
                    mm = round(float(val), 1)
                except (TypeError, ValueError):
                    continue
                # Todas las claves vistas de la estación (puede tener
                # dos sensores): la serie se pide por cada clave y los
                # puntos se fusionan por identidad, para que el
                # historial no quede partido entre claves.
                if s.get("key"):
                    sid = senamhi_station_id(dept, name)
                    if sid:
                        keys_by_id.setdefault(sid, set()).add(s["key"])
                if name not in best or mm > best[name]["mm"]:
                    prov = (s.get("province") or "").strip().replace("?", "Ñ").title()
                    dist = (s.get("district") or "").strip().replace("?", "Ñ").title()
                    if prov.upper() in ("NN", "N/N", "S/N", "SIN NOMBRE"):
                        continue
                    loc = f"{dist}, {prov}" if dist and prov else (prov or dist or "")
                    best[name] = {
                        "name": name.title(),
                        "dept": dept.title(),
                        "loc": loc,
                        "mm": mm,
                        "key": s.get("key") or "",
                    }
        stations.extend(best.values())
    if not stations:
        raise ValueError("la API del SENAMHI no devolvió estaciones")
    stations.sort(key=lambda s: (-s["mm"], s["name"]))
    # Total de los últimos 7 días por estación: primero desde el
    # historial acumulado (si ya cubre la ventana, no hace falta pedir
    # la serie); si no, una llamada a la serie diaria por estación.
    # En serie y con presupuesto global de 90 s: si la API del SENAMHI
    # se pone lenta, las estaciones que falten quedan sin d7 en este
    # paso (main() lo reintenta desde el historial ya fusionado).
    # De paso se recogen los puntos de la serie para el historial
    # diario (history), que main() acumula para el total de 30 días.
    t_series = time.time()
    history = {}
    prev_hist = migrate_senamhi_history(prev_hist, stations)
    for s in stations:
        sid = senamhi_station_id(s.get("dept"), s.get("name"))
        s["d7"], s["d7n"] = history_window_total(prev_hist, sid,
                                       day_iso, s["mm"], 7)
        if time.time() - t_series > 90:
            continue
        # Serie por cada clave conocida de la estación (la ganadora
        # primero), fusionando por día con el mayor valor: cada sensor
        # puede traer días que el otro no trae.
        keys = sorted(keys_by_id.get(sid) or set(),
                      key=lambda k: k != s.get("key"))
        if s.get("key") and s["key"] not in keys:
            keys.insert(0, s["key"])
        pts = {}
        for key in keys:
            for d_iso, mm in fetch_senamhi_series_points(key).items():
                if d_iso not in pts or mm > pts[d_iso]:
                    pts[d_iso] = mm
        if (s.get("d7n") or 0) < 7:
            tot, n = senamhi_window_total(pts, day_iso, s["mm"], 7)
            if n > (s.get("d7n") or 0):
                s["d7"], s["d7n"] = tot, n
        if sid and pts:
            for d_iso, mm in pts.items():
                cur = history.setdefault(d_iso, {}).get(sid)
                if cur is None or mm > cur:
                    history[d_iso][sid] = mm
            cur = history.setdefault(day_iso, {}).get(sid)
            if cur is None or s["mm"] > cur:
                history[day_iso][sid] = s["mm"]
    return {
        "date": date_es, "date_iso": day_iso, "period": "07:00–07:00",
        "source": "SENAMHI — API Observatorio, lluvia diaria acumulada",
        "api": True,
        "stations": stations,
        "history": history,
    }


def _probe_day(candidates):
    """Día publicado sin pasar por /dates: prueba los días candidatos
    (ISO, en orden) con /observations de Piura; el primer día que
    devuelva estaciones es el publicado. Devuelve None si ninguno
    responde."""
    for iso in candidates:
        for _attempt in range(2):
            try:
                obs = fetch_json(
                    f"{SENAMHI_API}/meteorology/observations"
                    f"?variable=PREC&date={iso}&department=PIURA", timeout=60,
                    user_agent=SENAMHI_UA)
            except Exception as e:
                _note_senamhi_err(e)
                continue
            data = obs.get("data") or {}
            rows = data if isinstance(data, list) else data.get("stations") or []
            if rows:
                return iso
    return None


def fetch_senamhi_series_points(key):
    """Puntos diarios de lluvia (PREC) de una estación SENAMHI
    ({fecha_iso: mm}) de la serie diaria del Observatorio (14 días).
    Devuelve {} si la estación no tiene clave o la llamada falla.
    Un 0,0 es dato (llovió cero), no ausencia: solo faltan los días
    que no vienen en la serie."""
    if not key:
        return {}
    try:
        series = fetch_json(
            f"{SENAMHI_API}/meteorology/stations/{key}/daily-series?variable=PREC",
            timeout=10, user_agent=SENAMHI_UA)
        points = {}
        for var in (series.get("data") or {}).get("variables") or []:
            if var.get("variable") == "PREC":
                for p in var.get("points") or []:
                    if p.get("date") and p.get("value") is not None:
                        points[p["date"]] = float(p["value"])
        return points
    except Exception as e:
        _note_senamhi_err(e)
        return {}


def senamhi_window_total(points, day_iso, day_mm, ndays):
    """Suma de lluvia de los últimos ndays días (07:00–07:00) de una
    estación, terminando en day_iso. points trae la serie diaria (sin
    el último día, que se toma de day_mm, el dato autorizado de
    /observations, que llega antes que la serie). Devuelve
    (total, días_con_dato): si faltan días, el total es la suma
    parcial de los disponibles y el conteo lo rotula en la web."""
    y, m, d = (int(x) for x in day_iso.split("-"))
    base = datetime(y, m, d)
    vals = []
    for i in range(ndays - 1, -1, -1):
        day = (base - timedelta(days=i)).strftime("%Y-%m-%d")
        if i == 0:
            vals.append(float(day_mm))
        elif day in points:
            vals.append(points[day])
    return (round(sum(vals), 1), len(vals)) if vals else (None, 0)


def history_window_total(hist, sid, day_iso, day_mm, ndays):
    """Suma de lluvia de los últimos ndays días (07:00–07:00) de una
    estación, desde el historial acumulado en data.json, indexado por
    identidad de estación (senamhi_station_id). El último día se toma
    de day_mm (el dato autorizado de /observations). Devuelve
    (total, días_con_dato): suma parcial rotulada si faltan días."""
    if not sid:
        return (None, 0)
    y, m, d = (int(x) for x in day_iso.split("-"))
    base = datetime(y, m, d)
    vals = []
    for i in range(ndays - 1, -1, -1):
        day = (base - timedelta(days=i)).strftime("%Y-%m-%d")
        if i == 0:
            vals.append(float(day_mm))
        else:
            mm = ((hist or {}).get(day) or {}).get(sid)
            if mm is not None:
                vals.append(float(mm))
    return (round(sum(vals), 1), len(vals)) if vals else (None, 0)


def merge_senamhi_history(prev_hist, new_hist, day_iso, stations=None):
    """Acumula el historial diario de lluvia SENAMHI
    ({fecha: {identidad: mm}}) y lo devuelve recortado a los últimos 30
    días terminando en day_iso. El historial previo se migra a identidad
    de estación (migrate_senamhi_history) antes de fusionar, así un
    data.json viejo indexado por clave se convierte en la primera
    escritura. Mismo día e identidad en ambos lados: se queda el mayor
    valor, el criterio de la desduplicación diaria, para no perder el
    sensor que más marcó ese día. Cada sincronización añade los 14 días
    de la serie de cada estación; al cabo de 30 días guardando, el
    historial cubre un mes entero y el total de 30 días (d30) deja de
    ser None. Los días que una estación no reportó no están en el
    historial, así que su d30 sigue en None: no se suma un total
    parcial."""
    hist = migrate_senamhi_history(prev_hist, stations)
    new_hist = migrate_senamhi_history(new_hist, stations)
    for d_iso, by_id in new_hist.items():
        for sid, mm in by_id.items():
            cur = hist.setdefault(d_iso, {}).get(sid)
            if cur is None or mm > cur:
                hist[d_iso][sid] = mm
    y, m, d = (int(x) for x in day_iso.split("-"))
    base = datetime(y, m, d)
    cutoff = (base - timedelta(days=29)).strftime("%Y-%m-%d")
    return {d_iso: v for d_iso, v in hist.items() if d_iso >= cutoff}


def senamhi_month_total(hist, sid, day_iso):
    """Total de lluvia de los últimos 30 días (07:00–07:00) de una
    estación, desde el historial acumulado indexado por identidad.
    Devuelve (total, días_con_dato): suma parcial si faltan días."""
    if not sid or not hist:
        return (None, 0)
    y, m, d = (int(x) for x in day_iso.split("-"))
    base = datetime(y, m, d)
    vals = []
    for i in range(29, -1, -1):
        day = (base - timedelta(days=i)).strftime("%Y-%m-%d")
        mm = (hist.get(day) or {}).get(sid)
        if mm is not None:
            vals.append(float(mm))
    return (round(sum(vals), 1), len(vals)) if vals else (None, 0)


def fetch_senamhi_now(prev_points):
    """Lluvia de ahora (mm/h) del SENAMHI, punto por punto.

    Misma API pública del Observatorio, sin clave:
    GET /api/station/stations/current-weather?latitude=&longitude=
    Devuelve la estación automática más cercana con su lectura horaria
    (temperatura, precipitación en mm/h, humedad, viento, fecha y hora).
    También se guardan temperatura actual, máx/mín, humedad y viento
    (pestaña Temperatura, "Solo actual en vivo", 7 dic 2026); el viento
    viene en km/h, como lo sirve la API.
    Verificado el 5 dic 2026: lecturas cada hora, con ~10 min a ~1 h de
    retraso. No hay endpoint masivo: una llamada por punto clave.
    Esto es intensidad ahora (mm/h), NO el acumulado del día: el
    acumulado sigue viniendo de la API diaria (fetch_senamhi_rain).
    Si la estación más cercana está a más de SENAMHI_NOW_MAX_KM, no se
    muestra su valor (no sería local). Si la llamada de un punto falla,
    se conserva su último valor bueno; si no hay, se omite el punto.
    """
    def _num(v):
        try:
            return round(float(v), 1) if v is not None else None
        except (TypeError, ValueError):
            return None
    points = []
    now_zones = {k: (FORECAST_ZONES[k], NOW_ZONES[k]) for k in FORECAST_ZONES}
    now_zones.update(NOW_EXTRA_ZONES)
    for key, ((lat, lon), (name, dept)) in now_zones.items():
        try:
            cur = fetch_json(
                f"{SENAMHI_API}/station/stations/current-weather"
                f"?latitude={lat}&longitude={lon}", timeout=30)
            data = cur.get("data") or {}
            st = data.get("station") or {}
            prec = data.get("precipitation") or {}
            mm_h = prec.get("value")
            try:
                mm_h = round(float(mm_h), 1) if mm_h is not None else None
            except (TypeError, ValueError):
                mm_h = None
            dist = st.get("distanceKm")
            try:
                dist = round(float(dist), 1) if dist is not None else None
            except (TypeError, ValueError):
                dist = None
            near = bool(data.get("available")) and dist is not None \
                and dist <= SENAMHI_NOW_MAX_KM
            # Temperatura actual, máx/mín, humedad y viento (pestaña
            # Temperatura): la API los da en el mismo objeto data.
            temp = data.get("temperature") or {}
            tmax = data.get("maxTemperature") or {}
            tmin = data.get("minTemperature") or {}
            hum = data.get("humidity") or {}
            wind = data.get("windSpeed") or {}
            wdir = data.get("windDirection") or {}
            # Fecha "05/12/2026" -> "5 dic 2026" (y "2026-12-05" para
            # saber en la web si el dato es de hoy).
            date_es = ""
            date_iso = ""
            try:
                dd, mm, yy = (int(x) for x in str(data.get("date", "")).split("/"))
                date_es = f"{dd} {MESES_ES[mm - 1]} {yy}"
                date_iso = f"{yy:04d}-{mm:02d}-{dd:02d}"
            except (ValueError, IndexError):
                date_es = str(data.get("date", ""))
                date_iso = ""
            points.append({
                "zone": key, "name": name, "dept": dept,
                "station": (st.get("name") or "").strip().replace("?", "Ñ").title() or None,
                "distance_km": dist, "near": near,
                "mm_h": mm_h if near else None,
                "temp_c": _num(temp.get("value")),
                "tmax_c": _num(tmax.get("value")),
                "tmin_c": _num(tmin.get("value")),
                "humidity_pct": _num(hum.get("value")),
                "wind_kmh": _num(wind.get("value")),
                "wind_dir": (wdir.get("abbreviation")
                             or wdir.get("name") or None),
                "time": str(data.get("time", "")),
                "date": date_es,
                "date_iso": date_iso,
            })
        except Exception:
            old = prev_points.get(key)
            if old:
                points.append(old)
            continue
    if not points:
        raise ValueError("la API del SENAMHI no devolvió clima actual")
    return {
        "source": "SENAMHI — API Observatorio, clima actual",
        "points": points,
    }


MESES_ES = ["ene", "feb", "mar", "abr", "may", "jun",
            "jul", "ago", "sep", "oct", "nov", "dic"]


def _fmt_es1(val):
    return f"{float(val):.1f}".replace(".", ",")


def update_forecast_verify(prev, out, now):
    """Actualiza automáticamente la verificación mensual de modelos
    (ECMWF vs GFS frente al pluviómetro real UDEP Piura) una vez al día,
    y guarda cada día el pronóstico emitido a 24 h en forecast_verify_history.
    Si falla la consulta, conserva el último bloque bueno sin inventar datos."""
    today_iso = now.date().isoformat()
    hist = dict(prev.get("forecast_verify_history") or {})
    piura_fc = out.get("forecast") or []
    piura_rain = (out.get("rain") or {}).get("piura") or {}

    # Guarda el pronóstico emitido hoy para mañana (24 h antes) para archivo exacto.
    if len(piura_fc) >= 2 and piura_fc[1].get("day"):
        target = piura_fc[1]["day"]
        entry = dict(hist.get(target) or {})
        entry.setdefault("ecmwf_24h", piura_fc[1].get("ecmwf"))
        entry.setdefault("gfs_24h", piura_fc[1].get("gfs"))
        hist[target] = entry
    if piura_rain.get("h24") is not None:
        entry = dict(hist.get(today_iso) or {})
        entry["udep_h24"] = piura_rain.get("h24")
        hist[today_iso] = entry
    # Recorta a los últimos 40 días para mantener data.json liviano.
    for old_k in sorted(hist.keys())[:-40]:
        hist.pop(old_k, None)
    out["forecast_verify_history"] = hist

    prev_fv = prev.get("forecast_verify")
    if isinstance(prev_fv, dict) and prev_fv.get("date_iso") == today_iso:
        out["forecast_verify"] = prev_fv
        return "ok (vigente hoy)"

    real_30d = piura_rain.get("d30")
    real_7d = piura_rain.get("d7")
    if real_30d is None or real_7d is None:
        if prev_fv:
            out["forecast_verify"] = prev_fv
        return "sin dato UDEP 30d/7d"

    end_d = now.date() - timedelta(days=1)
    start_d = end_d - timedelta(days=29)
    lat, lon = FORECAST_ZONES["piura"]
    url = (
        f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}"
        "&daily=precipitation_sum&models=ecmwf_ifs,gfs_seamless"
        "&timezone=America%2FLima&past_days=31&forecast_days=1"
    )
    j = fetch_json(url, timeout=30)
    daily = j.get("daily") or {}
    times = daily.get("time") or []
    ec_all = daily.get("precipitation_sum_ecmwf_ifs") or []
    gf_all = daily.get("precipitation_sum_gfs_seamless") or []
    rows = [
        (t, e, g) for t, e, g in zip(times, ec_all, gf_all)
        if start_d.isoformat() <= t <= end_d.isoformat()
    ]
    ec_vals = [float(e) for _, e, _ in rows if e is not None]
    gf_vals = [float(g) for _, _, g in rows if g is not None]
    if len(ec_vals) < 25 or len(gf_vals) < 25:
        if prev_fv:
            out["forecast_verify"] = prev_fv
        return "serie incompleta"

    ec_30 = round(sum(ec_vals), 1)
    ec_7 = round(sum(ec_vals[-7:]), 1)
    ec_days = sum(1 for v in ec_vals if v >= 1.0)
    gf_30 = round(sum(gf_vals), 1)
    gf_7 = round(sum(gf_vals[-7:]), 1)
    gf_days = sum(1 for v in gf_vals if v >= 1.0)
    err_ec = abs(ec_30 - float(real_30d))
    err_gf = abs(gf_30 - float(real_30d))
    winner = "ecmwf" if err_ec <= err_gf else "gfs"
    period = (f"{start_d.day} {MESES_ES[start_d.month - 1]} al "
              f"{end_d.day} {MESES_ES[end_d.month - 1]} {end_d.year}")

    if winner == "ecmwf":
        e_dir = "sobreestimó" if ec_30 > real_30d else "subestimó"
        g_dir = "sobreestimó" if gf_30 > real_30d else "subestimó"
        summary = (
            f"ECMWF quedó más cerca del pluviómetro UDEP ({_fmt_es1(ec_30)} frente a "
            f"{_fmt_es1(real_30d)} mm en 30 días, {e_dir} {_fmt_es1(err_ec)} mm), "
            f"mientras GFS {g_dir} más ({_fmt_es1(gf_30)} mm)."
        )
    else:
        g_dir = "sobreestimó" if gf_30 > real_30d else "subestimó"
        e_dir = "sobreestimó" if ec_30 > real_30d else "subestimó"
        summary = (
            f"GFS quedó más cerca del pluviómetro UDEP ({_fmt_es1(gf_30)} frente a "
            f"{_fmt_es1(real_30d)} mm en 30 días, {g_dir} {_fmt_es1(err_gf)} mm), "
            f"mientras ECMWF {e_dir} más ({_fmt_es1(ec_30)} mm)."
        )

    out["forecast_verify"] = {
        "date_iso": today_iso,
        "period": period,
        "real_30d": round(float(real_30d), 1),
        "real_7d": round(float(real_7d), 1),
        "ecmwf_30d": ec_30,
        "ecmwf_7d": ec_7,
        "ecmwf_days": ec_days,
        "gfs_30d": gf_30,
        "gfs_7d": gf_7,
        "gfs_days": gf_days,
        "winner": winner,
        "summary": summary,
    }
    return f"ok ({period}, ganador: {winner.upper()})"


def fetch_senamhi_avisos():
    """Lee avisos meteorológicos oficiales vigentes/emitidos del SENAMHI
    para Piura, Tumbes y Lambayeque desde main.php?dp=<dept>&p=aviso-meteorologico
    (variable JS AVMET_FILAS). Sin clave; solo avisos con estado 'v' (vigente)
    o 'e' (emitido)."""
    import re
    lvl_map = {2: "y", 3: "o", 4: "r"}
    lvl_name = {2: "Amarillo", 3: "Naranja", 4: "Rojo"}
    depts = [("Piura", "piura"), ("Tumbes", "tumbes"), ("Lambayeque", "lambayeque")]
    by_dept = {}
    total_active = 0
    for label, dp in depts:
        url = f"https://www.senamhi.gob.pe/main.php?dp={dp}&p=aviso-meteorologico"
        req = urllib.request.Request(url, headers={"User-Agent": SENAMHI_UA})
        with urllib.request.urlopen(req, timeout=20) as resp:
            html = resp.read().decode("utf-8", "replace")
            final_url = resp.geturl()
        m = re.search(r"var\s+AVMET_FILAS\s*=\s*(\[.*?\]);", html, re.S)
        if not m:
            # Desde el 16 dic 2026 esta dirección redirige al Observatorio
            # del SENAMHI y ya no trae la lista: el error lo dice claro.
            raise ValueError(f"sin AVMET_FILAS para {dp} (la página lleva a {final_url})")
        rows = json.loads(m.group(1))
        items = []
        for r in rows:
            if not isinstance(r, list) or len(r) < 10:
                continue
            st = str(r[0] or "").strip().lower()
            if st not in ("v", "e"):
                continue
            num_lvl = int(r[9]) if r[9] is not None else 0
            k = lvl_map.get(num_lvl)
            if not k:
                continue
            aid = str(r[1])
            yr = int(r[2])
            if str(r[7] or "")[:10] < now_lima().strftime("%Y-%m-%d"):
                continue  # aviso vencido: nunca se publica como vigente
            title = " ".join(str(r[3] or "").split())
            nro = r[4]
            items.append({
                "status": "vigente" if st == "v" else "emitido",
                "num": nro,
                "title": title,
                "start": r[6],
                "end": r[7],
                "level": k,
                "level_label": lvl_name.get(num_lvl, ""),
                "url": (f"https://www.senamhi.gob.pe/?p=aviso-meteorologico-vigente"
                        f"&a={yr}&b={aid}&c=00&d=SENA&dp={dp}"),
            })
        items.sort(key=lambda x: ({"r": 3, "o": 2, "y": 1}.get(x["level"], 0),
                                  1 if x["status"] == "vigente" else 0),
                   reverse=True)
        by_dept[label] = items
        total_active += len(items)
    return {
        "source": "SENAMHI — Avisos Meteorológicos oficiales",
        "by_dept": by_dept,
        "count": total_active,
    }


def quitar_avisos_vencidos(bloque):
    """Devuelve el bloque senamhi_avisos sin los avisos cuya fecha final ya
    pasó. Sirve para no conservar avisos viejos cuando la fuente falla."""
    if not isinstance(bloque, dict) or not isinstance(bloque.get("by_dept"), dict):
        return bloque
    hoy = now_lima().strftime("%Y-%m-%d")
    by = {d: [a for a in (l or []) if str(a.get("end") or "")[:10] >= hoy]
          for d, l in bloque["by_dept"].items()}
    return {**bloque, "by_dept": by, "count": sum(len(v) for v in by.values())}


def main():
    now = now_lima()
    now_ms = int(time.time() * 1000)
    prev = load_previous() or {}
    status = {}   # fuente -> "ok" | "sin dato nuevo (se conserva el último bueno)"

    # ---- base: copia del dato anterior, para conservar lo que falle ----
    out = {
        "generated_at_peru": now.strftime("%Y-%m-%d %H:%M"),
        "updated": f"{now.day} {MESES_ES[now.month - 1]} {now.year}, {now.strftime('%H:%M')} en Perú",
        "rain": prev.get("rain", {}),
        "temp": prev.get("temp", {}),
        "metar": prev.get("metar", []),
        "senamhi": prev.get("senamhi"),
        "senamhi_history": prev.get("senamhi_history", {}),
        "senamhi_now": prev.get("senamhi_now"),
        "senamhi_avisos": quitar_avisos_vencidos(prev.get("senamhi_avisos")),
        "forecast": prev.get("forecast", []),
        "forecast_verify": prev.get("forecast_verify"),
        "forecast_verify_history": prev.get("forecast_verify_history", {}),
        "radar_gif_updated": prev.get("radar_gif_updated"),
        "radar_png_updated": prev.get("radar_png_updated"),
        "radar_mp4_updated": prev.get("radar_mp4_updated"),
        "rivers_note": ("Ríos: informe diario GORE Piura datosh, hora no publicada. "
                        "El sincronizador no inventa caudales: los ríos solo se "
                        "actualizan cuando hay un informe nuevo verificado."),
        "status": status,
        "sources": {
            "temp_rain": "UDEP / ECRMM api/latest y api/historical",
            "forecast": "Open-Meteo ECMWF IFS + GFS",
            "metar": "NOAA Aviation Weather Center",
            "senamhi": "SENAMHI — API Observatorio, lluvia diaria acumulada",
            "senamhi_now": "SENAMHI — API Observatorio, clima actual",
        },
    }

    # ---- 1) UDEP api/latest: temperatura y lluvia actual ----
    try:
        latest = fetch_json("https://ecrmm.udep.edu.pe/api/latest", timeout=30)
        temp = {}
        for key in UDEP_KEYS:
            s = latest.get(key)
            if not s:
                continue
            st = STATIONS[key]
            ts = s.get("ts")
            when = fmt_time(datetime.fromtimestamp(ts / 1000, tz=LIMA)) if ts else None
            temp[key] = {
                "name": st["name"], "loc": st["loc"],
                "t": s.get("temperatura"), "hum": s.get("humedad"),
                "dew": s.get("puntoRocio"), "wind": s.get("viento"),
                "rain": s.get("lluvia"), "time": when,
            }
        if temp:
            out["temp"] = temp
            status["udep_latest"] = "ok"
        else:
            status["udep_latest"] = "sin dato nuevo"
    except Exception as e:  # noqa: BLE001 - se conserva el último bueno
        status["udep_latest"] = f"sin dato nuevo: {e}"

    # ---- 2) UDEP historical: lluvia 6h / 24h / 7d / 30d ----
    rain = dict(out["rain"]) if isinstance(out["rain"], dict) else {}
    rain_ok = 0
    for key in UDEP_KEYS:
        st = STATIONS[key]
        entry = dict(rain.get(key, {"name": st["name"], "loc": st["loc"]}))
        try:
            entry["h6"] = rain_6h(key, now_ms)
            entry["h24"] = sum_rain_history(key, "24h")
            entry["d7"] = sum_rain_history(key, "7d")
            entry["d30"] = sum_rain_history(key, "30d")
            entry.pop("nodata", None)
            rain[key] = entry
            rain_ok += 1
        except Exception:
            # Paita no tiene pluviómetro: su histórico devuelve sensores vacíos.
            # Se marca "sin dato", nunca un cero falso.
            if key == "paita":
                entry.update({"h6": None, "h24": None, "d7": None, "d30": None,
                              "nodata": True})
                rain[key] = entry
            # Las demás conservan su último valor bueno.
            continue
    if rain_ok:
        out["rain"] = rain
        status["udep_rain"] = f"ok ({rain_ok} de {len(UDEP_KEYS)} estaciones)"
    else:
        status["udep_rain"] = "sin dato nuevo"

    # ---- 3) Open-Meteo: pronóstico ECMWF + GFS, 5 días, 9 zonas ----
    # Se conserva el pronóstico anterior de cada zona si su llamada falla
    # (por ejemplo, límite diario de Open-Meteo): nunca se inventa.
    prev_forecasts = prev.get("forecasts") or {}
    if prev.get("forecast") and "piura" not in prev_forecasts:
        prev_forecasts["piura"] = prev["forecast"]
    forecasts = dict(prev_forecasts)
    fc_ok = []
    for key in FORECAST_ZONES:
        lat, lon = FORECAST_ZONES[key]
        try:
            url = (f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}"
                   "&daily=precipitation_sum,temperature_2m_max,temperature_2m_min"
                   "&models=ecmwf_ifs,gfs_seamless&timezone=America%2FLima&forecast_days=5")
            fc = fetch_json(url, timeout=30)
            daily = fc.get("daily", {})
            days = daily.get("time", [])
            zone_fc = []
            for i, day in enumerate(days):
                zone_fc.append({
                    "day": day,
                    "ecmwf": daily.get("precipitation_sum_ecmwf_ifs", [None] * len(days))[i],
                    "gfs": daily.get("precipitation_sum_gfs_seamless", [None] * len(days))[i],
                    "emax": daily.get("temperature_2m_max_ecmwf_ifs", [None] * len(days))[i],
                    "emin": daily.get("temperature_2m_min_ecmwf_ifs", [None] * len(days))[i],
                    "gmax": daily.get("temperature_2m_max_gfs_seamless", [None] * len(days))[i],
                    "gmin": daily.get("temperature_2m_min_gfs_seamless", [None] * len(days))[i],
                })
            if zone_fc:
                forecasts[key] = zone_fc
                fc_ok.append(key)
        except Exception:  # noqa: BLE001 - se conserva el último bueno de esa zona
            continue
    out["forecasts"] = forecasts
    if forecasts.get("piura"):
        out["forecast"] = forecasts["piura"]  # compatibilidad: Piura por defecto
    status["openmeteo"] = (f"ok ({len(fc_ok)} de {len(FORECAST_ZONES)} zonas)"
                           if fc_ok else "sin dato nuevo")

    # ---- 3b) Verificación automática últimos 30 días (Piura ciudad) ----
    try:
        status["forecast_verify"] = update_forecast_verify(prev, out, now)
    except Exception as e:  # noqa: BLE001
        if prev.get("forecast_verify"):
            out["forecast_verify"] = prev["forecast_verify"]
        status["forecast_verify"] = f"sin dato nuevo: {e}"

    # ---- 4) METAR: aeropuertos ----
    try:
        url = ("https://aviationweather.gov/api/data/metar?ids="
               + ",".join(METAR_IDS) + "&format=json")
        rows = fetch_json(url, timeout=30)
        by_id = {r.get("icaoId"): r for r in rows if r.get("icaoId")}
        metar = []
        for code in METAR_IDS:
            m = by_id.get(code)
            if not m:
                continue
            emoji, label = metar_emoji(m)
            wx = (m.get("wxString") or "").strip()
            if wx:
                label += f" · {wx}"
            else:
                label += " · Sin lluvia"
            metar.append({
                "city": METAR_CITY[code], "code": code, "emoji": emoji,
                "label": label, "t": m.get("temp"), "dew": m.get("dewp"),
                "obs": m.get("reportTime"),  # hora UTC de la observación METAR
                "wind": (f"{m.get('wdir')}° a {m.get('wspd')} kt"
                         if m.get("wdir") is not None and m.get("wspd") is not None else "sin dato"),
                "q": f"Q{m.get('altim')}" if m.get("altim") else "",
            })
        if metar:
            out["metar"] = metar
            status["metar"] = "ok"
        else:
            status["metar"] = "sin dato nuevo"
    except Exception as e:  # noqa: BLE001
        status["metar"] = f"sin dato nuevo: {e}"

    # ---- 5) SENAMHI: lluvia diaria acumulada de todas las estaciones ----
    # API pública del Observatorio (sin clave). Se consulta el último día
    # publicado y se guardan todas las estaciones de Piura, Tumbes y
    # Lambayeque que reportaron. Si la API falla, se conserva el último
    # bloque bueno (la web sigue mostrando su fecha real).
    try:
        if os.environ.get("GITHUB_ACTIONS") == "true" and not os.environ.get("FORCE_SENAMHI_GH"):
            raise _DelegatedToVM()
        sen = fetch_senamhi_rain(prev.get("senamhi_history"),
                                 (prev.get("senamhi") or {}).get("date_iso"))
        prev_sen = prev.get("senamhi") or {}
        if prev_sen.get("date_iso") == sen["date_iso"] and prev_sen.get("stations"):
            # La API devuelve en cada llamada un subconjunto distinto de
            # estaciones del mismo día (comprobado el 5 dic 2026: 35 y 42
            # estaciones en llamadas seguidas a Piura, con Miraflores
            # presente en unas y ausente en otras). Para que ninguna ficha
            # desaparezca entre sincronizaciones, se acumula la cobertura
            # del día: se actualizan los valores de las estaciones
            # presentes y se conservan las ausentes. Al cambiar de día
            # se reemplaza el bloque entero.
            # Los nombres viejos pueden traer "?" en lugar de "Ñ"
            # (versión anterior al arreglo): se normalizan al fusionar
            # para no duplicar la misma estación. Ojo: "?" separa palabras
            # en .title(), así que "CA?AVERAL" quedó como "Ca?Averal" y
            # hay que re-titular después de restaurar la Ñ.
            merged = {}
            for _s in prev_sen["stations"]:
                _s = dict(_s,
                         name=_s["name"].replace("?", "Ñ").title(),
                         loc=_s.get("loc", "").replace("?", "Ñ").title())
                merged[(_s["dept"], _s["name"])] = _s
            for s in sen["stations"]:
                merged[(s["dept"], s["name"])] = s
            sen["stations"] = sorted(merged.values(),
                                     key=lambda s: (-s["mm"], s["name"]))
        out["senamhi"] = sen
        # Historial diario SENAMHI: se acumula día a día en data.json
        # para que los totales de 7 y 30 días salgan de nuestro propio
        # acumulado (la API solo da 15 días hacia atrás). El historial
        # se recorta a los últimos 30 días. El punto de hoy se anota
        # para todas las estaciones del bloque (también las que vienen
        # del bloque anterior por la fusión de cobertura del mismo día,
        # cuya serie no se volvió a pedir). d7 y d30 salen "No hay
        # datos" hasta que el historial cubra su ventana o si falta
        # algún día: el total parcial se rotula con los días disponibles.
        hist = merge_senamhi_history(prev.get("senamhi_history"),
                                     sen.get("history"), sen["date_iso"],
                                     out["senamhi"]["stations"])
        for s in out["senamhi"]["stations"]:
            sid = senamhi_station_id(s.get("dept"), s.get("name"))
            if sid:
                cur = hist.setdefault(sen["date_iso"], {}).get(sid)
                if cur is None or s["mm"] > cur:
                    hist[sen["date_iso"]][sid] = s["mm"]
        out["senamhi_history"] = hist
        for s in out["senamhi"]["stations"]:
            sid = senamhi_station_id(s.get("dept"), s.get("name"))
            tot, n = history_window_total(hist, sid,
                                           sen["date_iso"], s["mm"], 7)
            if n >= (s.get("d7n") or 0):
                s["d7"], s["d7n"] = tot, n
            s["d30"], s["d30n"] = senamhi_month_total(hist, sid, sen["date_iso"])
        n_sen = len(out["senamhi"]["stations"])
        status["senamhi"] = (f"ok ({n_sen} estaciones, "
                             f"{out['senamhi']['date']}; historial {len(hist)} días)")
    except _DelegatedToVM:
        status["senamhi"] = (prev.get("status") or {}).get("senamhi") or "delegado a VM de Coco"
    except Exception as e:  # noqa: BLE001 - se conserva el último bueno
        status["senamhi"] = f"sin dato nuevo: {e}"

    # ---- 6) Radar UDEP: horas + animación MP4 24-bit en rama huérfana `media` ----
    # Convierte el GIF de 3 h de la UDEP a MP4 H.264 (960x768, ~400-550 KB,
    # colores reales 24-bit) y lo publica en la rama huérfana `media` (1 solo
    # commit force-push) para no inflar el historial de `main`.
    try:
        gif_url = "https://ecrmm.udep.edu.pe/Radar/src/lluvia_3h/3h.gif"
        png_url = "https://ecrmm.udep.edu.pe/Radar/src/live/radar.png"
        ctx = _ssl_ctx()
        req = urllib.request.Request(gif_url, headers={"User-Agent": "MeteoPiura-sync/1.0"})
        with urllib.request.urlopen(req, timeout=60, context=ctx) as resp:
            gif_bytes = resp.read()
            gif_lm = resp.headers.get("Last-Modified")
        req = urllib.request.Request(png_url, method="HEAD",
                                     headers={"User-Agent": "MeteoPiura-sync/1.0"})
        with urllib.request.urlopen(req, timeout=30, context=ctx) as resp:
            png_lm = resp.headers.get("Last-Modified")
        if gif_lm:
            out["radar_gif_updated"] = datetime.strptime(
                gif_lm, "%a, %d %b %Y %H:%M:%S %Z").replace(
                tzinfo=timezone.utc).isoformat()
            status["radar_gif"] = "ok"
        if png_lm:
            out["radar_png_updated"] = datetime.strptime(
                png_lm, "%a, %d %b %Y %H:%M:%S %Z").replace(
                tzinfo=timezone.utc).isoformat()
            status["radar_png"] = "ok"
        need_mp4 = (not out.get("radar_mp4_updated")) or (
            out.get("radar_gif_updated") and out["radar_gif_updated"] != prev.get("radar_mp4_updated")
        )
        if need_mp4:
            try:
                try:
                    from PIL import Image  # noqa: F401
                except ImportError:
                    subprocess.run([sys.executable, "-m", "pip", "install",
                                    "--quiet", "pillow"], check=True, timeout=300)
                    from PIL import Image  # noqa: F401
                import io
                im = Image.open(io.BytesIO(gif_bytes))
                rgb_frames = []
                try:
                    while True:
                        rgb_frames.append(
                            im.convert("RGB").resize((960, 768), Image.BILINEAR)
                        )
                        im.seek(im.tell() + 1)
                except EOFError:
                    pass
                if rgb_frames:
                    picked = rgb_frames[::2]
                    if picked[-1] is not rgb_frames[-1]:
                        picked.append(rgb_frames[-1])
                    tmpdir = tempfile.mkdtemp(prefix="radar_mp4_")
                    try:
                        for i, fr in enumerate(picked):
                            fr.save(os.path.join(tmpdir, f"f_{i:03d}.png"))
                        mp4_out = os.path.join(tmpdir, "radar-3h-rapido.mp4")
                        ffmpeg_bin = shutil.which("ffmpeg")
                        if not ffmpeg_bin:
                            try:
                                import imageio_ffmpeg  # noqa: F401
                            except ImportError:
                                subprocess.run([sys.executable, "-m", "pip", "install",
                                                "--quiet", "imageio-ffmpeg"], check=True, timeout=300)
                                import imageio_ffmpeg  # noqa: F401
                            ffmpeg_bin = imageio_ffmpeg.get_ffmpeg_exe()
                        ff = subprocess.run(
                            [ffmpeg_bin, "-y", "-stream_loop", "2", "-framerate", "1000/240",
                             "-i", os.path.join(tmpdir, "f_%03d.png"),
                             "-c:v", "libx264", "-pix_fmt", "yuv420p",
                             "-crf", "23", "-preset", "fast",
                             "-movflags", "+faststart", mp4_out],
                            capture_output=True, text=True, timeout=180,
                        )
                        if ff.returncode == 0 and os.path.exists(mp4_out):
                            kb = os.path.getsize(mp4_out) // 1024
                            status["radar_fast_mp4"] = f"codificado ({len(picked)} cuadros, {kb} KB)"
                            if os.environ.get("GITHUB_ACTIONS") == "true":
                                try:
                                    publish_to_media_branch(
                                        "assets/radar-3h-rapido.mp4",
                                        mp4_out,
                                        f"Radar UDEP MP4 ({out.get('radar_gif_updated') or now.strftime('%Y-%m-%d %H:%M')})",
                                    )
                                    out["radar_mp4_updated"] = out.get("radar_gif_updated") or now.isoformat()
                                    status["radar_fast_mp4"] += " y publicado en rama media"
                                except Exception as ge:  # noqa: BLE001
                                    status["radar_fast_mp4"] += f" (no se pudo publicar en media: {ge})"
                        else:
                            status["radar_fast_mp4"] = f"ffmpeg falló: {(ff.stderr or '')[-120:]}"
                    finally:
                        shutil.rmtree(tmpdir, ignore_errors=True)
            except ImportError:
                status["radar_fast_mp4"] = "sin PIL, no regenerado"
        else:
            status["radar_fast_mp4"] = "sin cambios"
    except Exception as e:  # noqa: BLE001
        status["radar_gif"] = f"sin dato nuevo: {e}"

    # ---- 7) SENAMHI: ¿llueve ahora? (mm/h de la estación más cercana) ----
    # Misma API pública del Observatorio (sin clave), endpoint
    # current-weather: una llamada por punto clave (13 zonas). Si la
    # estación más cercana está a más de 10 km, no se muestra su valor.
    # Si todo falla, se conserva el último bloque bueno.
    try:
        prev_now = prev.get("senamhi_now") or {}
        prev_points = {p["zone"]: p for p in prev_now.get("points", [])}
        now_data = fetch_senamhi_now(prev_points)
        out["senamhi_now"] = now_data
        n_now = len(now_data["points"])
        n_near = sum(1 for p in now_data["points"] if p.get("near"))
        status["senamhi_now"] = f"ok ({n_near} de {n_now} puntos con estación cercana)"
    except Exception as e:  # noqa: BLE001 - se conserva el último bueno
        status["senamhi_now"] = f"sin dato nuevo: {e}"

    # ---- 7b) SENAMHI: avisos meteorológicos oficiales vigentes ----
    try:
        if os.environ.get("GITHUB_ACTIONS") == "true" and not os.environ.get("FORCE_SENAMHI_GH"):
            raise _DelegatedToVM()
        avisos = fetch_senamhi_avisos()
        out["senamhi_avisos"] = avisos
        status["senamhi_avisos"] = f"ok ({avisos['count']} avisos en norte)"
    except _DelegatedToVM:
        status["senamhi_avisos"] = (prev.get("status") or {}).get("senamhi_avisos") or "delegado a VM de Coco"
    except Exception as e:  # noqa: BLE001 - se conserva el último bueno
        status["senamhi_avisos"] = f"sin dato nuevo: {e}"

    # ---- 8) Carrera con la fusión SENAMHI de la VM ----
    # senamhi_vm_fetch.py fusiona el bloque SENAMHI desde la computadora
    # de Coco cuando el corredor no llega a la API diaria. Un run que
    # empezó con un bloque viejo y falló el paso SENAMHI republicaba ese
    # bloque viejo encima de la fusión (6 dic 2026 23:28 CET: el bloque
    # del 5 dic volvió al 4 dic en el commit d4f72fd2). Antes de escribir
    # data.json se vuelve a leer el data.json de origin/main y, solo para
    # las claves SENAMHI, se queda el bloque más reciente por date_iso,
    # con su historial y su status. Todo lo demás sale del cálculo local.
    # Si la lectura falla, se sigue con el cálculo local sin romper nada.
    repo_data = read_repo_data_json()
    if repo_data is not None:
        (out["senamhi"], out["senamhi_history"],
         status["senamhi"]) = newest_senamhi_block(
            out.get("senamhi"), out.get("senamhi_history", {}),
            status.get("senamhi"), repo_data)
        # Misma carrera para la lluvia de ahora: el paso senamhi_now
        # conserva los prev_points de su checkout viejo cuando la llamada
        # falla, y los puntos quedaban atascados en el día anterior (6 dic
        # 2026: Sullana seguía en 8,4 mm/h del 5 dic aunque la API ya daba
        # 0,0). Por zona se queda el punto más reciente por (fecha, hora);
        # el status se recalcula solo si el repo aportó algún punto nuevo,
        # para no tapar un "sin dato nuevo" local cuando nada cambió.
        merged_now, now_status, adopted = newest_senamhi_now(
            out.get("senamhi_now"), repo_data.get("senamhi_now"))
        if merged_now is not None:
            out["senamhi_now"] = merged_now
            if adopted:
                status["senamhi_now"] = now_status

    out["status"] = status
    # Orden fijo de estaciones (Renzo): el dict heredado del data.json anterior
    # puede venir en orden alfabético y Python conserva ese orden al actualizar
    # claves existentes; por eso la web salía con Bayóvar primero.
    for _k in ("rain", "temp"):
        if isinstance(out.get(_k), dict):
            out[_k] = {k: out[_k][k] for k in UDEP_KEYS if k in out[_k]}
    os.makedirs(os.path.dirname(DATA_PATH), exist_ok=True)
    with open(DATA_PATH, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(json.dumps({"generated_at_peru": out["generated_at_peru"], "status": status},
                     ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
