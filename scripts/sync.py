#!/usr/bin/env python3
"""
MeteoPiura — sincronizador cada 15 minutos.
Solo usa la biblioteca estándar de Python, sin claves ni tokens.
Descarga:
  - UDEP api/latest (temperatura, humedad, rocío, viento, lluvia actual)
  - UDEP api/historical?id=<estación>&type=Rain&preset=24h|7d|30d (lluvia acumulada)
  - Open-Meteo pronóstico ECMWF IFS + GFS para Piura (-5,19, -80,63)
  - METAR aviationweather.gov (SPUR, SPME, SPYL, SPHI, SPRU)
Escribe data/data.json con fecha/hora en Perú y fuente por dato.
Si una fuente falla, conserva el último dato bueno y marca
"sin dato nuevo" con su hora. Nunca inventa un dato.
Uso:  python3 scripts/sync.py   (se ejecuta desde la raíz del repo)
"""
import json
import os
import sys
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
    "chavez":      (-5.137359, -80.305831),
    "paita":       (-5.01, -80.97),
    "morropon":    (-5.25, -80.00),
    "negritos":    (-4.654428, -81.3056025),
    "huancabamba": (-5.4220777, -79.5174150),
    "bayovar":     (-5.8211101, -81.0382015),
}
METAR_IDS = ["SPUR", "SPME", "SPYL", "SPHI", "SPRU"]
METAR_CITY = {"SPUR": "Piura", "SPME": "Tumbes", "SPYL": "Talara", "SPHI": "Chiclayo", "SPRU": "Trujillo"}


def now_lima():
    return datetime.now(LIMA)


def fmt_time(dt):
    return dt.strftime("%H:%M")


def fetch_json(url, timeout=30):
    req = urllib.request.Request(url, headers={"User-Agent": "MeteoPiura-sync/1.0"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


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
    """Suma los bloques de 10 min de las últimas 6 horas (preset 24h)."""
    url = ("https://ecrmm.udep.edu.pe/api/historical"
           f"?id={station}&type=Rain&preset=24h")
    data = fetch_json(url)
    cutoff = now_ms - 6 * 3600 * 1000
    total = 0.0
    seen = 0
    for sensor in data.get("sensors", []):
        for point in sensor.get("data", []):
            ts = point.get("hour_ts")
            avg = point.get("avg")
            if ts is not None and avg is not None and ts >= cutoff:
                total += float(avg)
                seen += 1
    if seen == 0:
        raise ValueError(f"sin bloques de lluvia 6h para {station}")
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


def main():
    now = now_lima()
    now_ms = int(time.time() * 1000)
    prev = load_previous() or {}
    status = {}   # fuente -> "ok" | "sin dato nuevo (se conserva el último bueno)"

    # ---- base: copia del dato anterior, para conservar lo que falle ----
    out = {
        "generated_at_peru": now.strftime("%Y-%m-%d %H:%M"),
        "updated": f"{now.strftime('%-d %b %Y, %H:%M')} en Perú",
        "rain": prev.get("rain", {}),
        "temp": prev.get("temp", {}),
        "metar": prev.get("metar", []),
        "forecast": prev.get("forecast", []),
        "rivers_note": ("Ríos: informe diario GORE Piura datosh, hora no publicada. "
                        "El sincronizador no inventa caudales: los ríos solo se "
                        "actualizan cuando hay un informe nuevo verificado."),
        "status": status,
        "sources": {
            "temp_rain": "UDEP / ECRMM api/latest y api/historical",
            "forecast": "Open-Meteo ECMWF IFS + GFS",
            "metar": "NOAA Aviation Weather Center",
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
            if key == "paita":
                temp[key]["note"] = "Temp. del agua 28,74 °C (foto 3 dic)"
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

    # ---- 3) Open-Meteo: pronóstico ECMWF + GFS, 5 días, 7 zonas ----
    # Se conserva el pronóstico anterior de cada zona si su llamada falla
    # (por ejemplo, límite diario de Open-Meteo): nunca se inventa.
    prev_forecasts = prev.get("forecasts") or {}
    if prev.get("forecast") and "piura" not in prev_forecasts:
        prev_forecasts["piura"] = prev["forecast"]
    forecasts = dict(prev_forecasts)
    fc_ok = []
    for key in UDEP_KEYS:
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
    status["openmeteo"] = (f"ok ({len(fc_ok)} de {len(UDEP_KEYS)} zonas)"
                           if fc_ok else "sin dato nuevo")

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
